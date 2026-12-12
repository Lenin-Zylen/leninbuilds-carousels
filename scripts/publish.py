#!/usr/bin/env python3
"""Publish approved carousels to Instagram. Runs in GitHub Actions.

For every posts/<slug>/publish.json that has "approved": true and no result.json yet
(and, if it has "publish_at", only once that time has passed):
create a container per slide, a carousel container, publish, then write result.json.
The META_TOKEN secret holds Lenin's long-lived user token (or a Page token);
the Page token is looked up at run time. Tokens are never printed.
"""
import datetime, json, os, pathlib, sys, time, urllib.error, urllib.parse, urllib.request

G = 'https://graph.facebook.com/v21.0/'
CFG = json.loads(pathlib.Path('config.json').read_text())
SECRET = os.environ['META_TOKEN'].strip()


def page_token(page_id):
    """Swap a user token for the Page's token; if the secret already is a Page token, keep it."""
    q = urllib.parse.urlencode({'fields': 'id,access_token', 'access_token': SECRET})
    try:
        pages = json.load(urllib.request.urlopen(G + 'me/accounts?' + q)).get('data', [])
    except urllib.error.HTTPError:
        return SECRET
    for p in pages:
        if p['id'] == page_id:
            return p['access_token']
    return SECRET


TOKEN = page_token(CFG['accounts']['leninbuilds.ai']['page_id'])
TOKENS = {k: page_token(v['page_id']) for k, v in CFG['accounts'].items()}
RAW = f"https://raw.githubusercontent.com/{os.environ['GITHUB_REPOSITORY']}/main"


def call(path, params, post=False):
    params = dict(params, access_token=TOKEN)
    data = urllib.parse.urlencode(params).encode() if post else None
    url = G + path + ('' if post else '?' + urllib.parse.urlencode(params))
    try:
        return json.load(urllib.request.urlopen(urllib.request.Request(url, data)))
    except urllib.error.HTTPError as e:
        msg = json.load(e).get('error', {}).get('message', 'unknown error')
        raise RuntimeError(f'{path}: {msg}')


def wait_ready(cid):
    for _ in range(45):
        s = call(cid, {'fields': 'status_code'}).get('status_code')
        if s == 'FINISHED':
            return
        if s == 'ERROR':
            raise RuntimeError(f'container {cid} failed')
        time.sleep(2)
    raise RuntimeError(f'container {cid} not ready in time')


def due(spec):
    """True if the post has no publish_at, or its publish_at (ISO time with offset) has passed."""
    at = spec.get('publish_at')
    if not at:
        return True
    when = datetime.datetime.fromisoformat(at)
    if when.tzinfo is None:
        when = when.replace(tzinfo=datetime.timezone(datetime.timedelta(hours=5, minutes=30)))  # IST
    return datetime.datetime.now(datetime.timezone.utc) >= when


def publish(post_dir):
    spec = json.loads((post_dir / 'publish.json').read_text())
    global TOKEN
    account = spec.get('account', 'leninbuilds.ai')
    ig = CFG['accounts'][account]['ig_user_id']
    TOKEN = TOKENS[account]
    slides = spec.get('slides') or sorted(p.name for p in post_dir.glob('slide-*.png'))
    if not 2 <= len(slides) <= 10:
        raise RuntimeError(f'need 2 to 10 slides, found {len(slides)}')
    children = []
    for f in slides:
        r = call(f'{ig}/media', {'image_url': f'{RAW}/{post_dir.as_posix()}/{f}', 'is_carousel_item': 'true'}, post=True)
        wait_ready(r['id'])
        children.append(r['id'])
        print(f'  slide ready: {f}')
    car = call(f'{ig}/media', {'media_type': 'CAROUSEL', 'children': ','.join(children), 'caption': spec['caption']}, post=True)
    wait_ready(car['id'])
    pub = call(f'{ig}/media_publish', {'creation_id': car['id']}, post=True)
    link = call(pub['id'], {'fields': 'permalink'}).get('permalink')
    return {'status': 'published', 'media_id': pub['id'], 'permalink': link, 'account': account,
            'published_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}


if __name__ == '__main__':
    check = {}
    for name, acc in CFG['accounts'].items():
        TOKEN = TOKENS[name]
        try:
            me = call(acc['ig_user_id'], {'fields': 'username'})
            print(f"token check: OK, can reach @{me.get('username')}")
            check[name] = 'ok'
        except RuntimeError:
            print(f'token check: cannot reach {name}, update the META_TOKEN secret')
            check[name] = 'cannot reach'
    scheduled_run = os.environ.get('GITHUB_EVENT_NAME') == 'schedule'
    pathlib.Path('status').mkdir(exist_ok=True)
    if not scheduled_run:  # avoid a commit every 15 minutes
      pathlib.Path('status/token-check.json').write_text(json.dumps({'checked_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'accounts': check}, indent=2) + '\n')
    failed = False
    for pj in sorted(pathlib.Path('posts').glob('*/publish.json')):
        d = pj.parent
        if (d / 'result.json').exists():
            continue
        spec = json.loads(pj.read_text())
        if spec.get('approved') is not True:
            print(f'skip {d.name}: not approved')
            continue
        if not due(spec):
            print(f"wait {d.name}: scheduled for {spec['publish_at']}")
            continue
        print(f'publishing {d.name}')
        try:
            res = publish(d)
            print(f"  published: {res['permalink']}")
        except Exception as e:
            failed = True
            res = {'status': 'error', 'error': str(e).replace(SECRET, '***')}
            print(f"  ERROR: {res['error']}")
        (d / 'result.json').write_text(json.dumps(res, indent=2) + '\n')
    sys.exit(1 if failed else 0)
