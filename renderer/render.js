// Lenin Builds carousel renderer v2 (light, proof-led style)
// Usage: node render.js spec.json [outDir]
// Output: slide-01.png … (1080x1350), preview.png (all slides), caption.txt
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const specPath = process.argv[2];
if (!specPath) { console.error('Usage: node render.js spec.json [outDir]'); process.exit(1); }
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const baseDir = path.dirname(path.resolve(specPath));
const outDir = process.argv[3] || path.join(baseDir, 'out');
fs.mkdirSync(outDir, { recursive: true });

const ACCOUNTS = {
  'leninbuilds.ai': { handle: '@leninbuilds.ai', name: 'Lenin K', accent: '#f0531c', hi: '#ffd23f', tagline: 'AI tools in Tamil' },
  'buildwithlenin': { handle: '@buildwithlenin', name: 'Lenin K', accent: '#2457ff', hi: '#ffd23f', tagline: 'AI agents, code and automation' },
};
const A = { ...(ACCOUNTS[spec.account] || ACCOUNTS['leninbuilds.ai']), ...(spec.tagline ? { tagline: spec.tagline } : {}) };
const AVATAR_FILE = [path.join(__dirname, '../assets/lenin-avatar.jpg'), path.join(__dirname, 'assets/lenin-avatar.jpg')].find(f => fs.existsSync(f)) || '';
const AVATAR = AVATAR_FILE ? 'data:image/jpeg;base64,' + fs.readFileSync(AVATAR_FILE).toString('base64') : null;

const FS = path.join(__dirname, 'node_modules/@fontsource');
// Fonts are embedded as data URIs: pages loaded with setContent can't read file:// URLs.
const ff = (fam, w, file) => `@font-face{font-family:${fam};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(FS, file)).toString('base64')}) format('woff2')}`;
const fontCSS = [
  ff('Jakarta', 500, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2'),
  ff('Jakarta', 700, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2'),
  ff('Jakarta', 800, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2'),
  ff('Inter', 500, 'inter/files/inter-latin-500-normal.woff2'),
  ff('Inter', 600, 'inter/files/inter-latin-600-normal.woff2'),
  ff('Inter', 700, 'inter/files/inter-latin-700-normal.woff2'),
  ff('Hand', 700, 'caveat/files/caveat-latin-700-normal.woff2'),
  ff('Tamil', 600, 'noto-sans-tamil/files/noto-sans-tamil-tamil-600-normal.woff2'),
  ff('Tamil', 800, 'noto-sans-tamil/files/noto-sans-tamil-tamil-800-normal.woff2'),
  ff('Mono', 600, 'jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2'),
].join('\n');

const css = `${fontCSS}
${spec.lang === 'ta' ? 'h1,h2{line-height:1.28!important}' : ''}
:root{--paper:#f6f2ea;--card:#ffffff;--ink:#17140f;--ink2:#5c564c;--line:#e4ddcf;--hi:${A.hi};--accent:${A.accent};--good:#1f9d55;--bad:#d93a2b}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;background:var(--paper);color:var(--ink);overflow:hidden;font-family:Inter,'Tamil',sans-serif}
.s{width:1080px;height:1350px;padding:64px 80px 64px;display:flex;flex-direction:column;position:relative;overflow:hidden}
.top{display:flex;justify-content:space-between;align-items:center;font:600 26px/1 Inter,Tamil,sans-serif;color:var(--ink2);flex:none}
.top .who{display:flex;align-items:center;gap:14px}
.av{width:44px;height:44px;border-radius:50%;background:var(--ink);color:var(--paper);font:800 20px/44px Jakarta,Tamil,sans-serif;text-align:center}
.top .ct{font-family:Mono,monospace;font-size:24px;letter-spacing:1px}
.bot{display:flex;justify-content:space-between;align-items:center;flex:none;margin-top:36px;height:72px}
.dots{display:flex;gap:10px}.dots i{width:12px;height:12px;border-radius:50%;background:var(--line)}.dots i.on{background:var(--ink);width:36px;border-radius:6px}
.next{width:72px;height:72px;border-radius:50%;background:var(--ink);display:grid;place-items:center}
.next svg{width:34px;height:34px}
.body{flex:1;min-height:0;display:flex;flex-direction:column}
h1{font:800 104px/1.0 Jakarta,Tamil,sans-serif;letter-spacing:-.035em}
h2{font:800 72px/1.04 Jakarta,Tamil,sans-serif;letter-spacing:-.03em}
.ta{font:800 46px/1.35 Tamil,Jakarta,Tamil,sans-serif;color:var(--accent)}
.sub{font:600 38px/1.35 Inter,Tamil,sans-serif;color:var(--ink2)}
.p{white-space:pre-line;font:500 40px/1.38 Inter,'Tamil',sans-serif;color:var(--ink)}
.p b,.sub b{font-weight:700;color:var(--ink)}
mark{background:linear-gradient(transparent 52%,var(--hi) 52%);color:inherit;padding:0 .08em}
em{font-style:normal;color:var(--accent)}
.tile{border-radius:26%;display:grid;place-items:center;color:#fff;font:800 1em/1 Jakarta,Tamil,sans-serif;letter-spacing:-.03em;box-shadow:0 6px 16px rgba(23,20,15,.12);overflow:hidden;flex:none}
.tile img{width:100%;height:100%;object-fit:cover}
.chip{display:inline-flex;align-items:center;gap:12px;align-self:flex-start;border:2px solid var(--line);background:var(--card);border-radius:999px;padding:12px 26px;font:700 28px/1 Inter,Tamil,sans-serif;color:var(--ink)}
.chip i{width:14px;height:14px;border-radius:50%;background:var(--good)}
.frame{flex:1;min-height:0;background:var(--card);border:2px solid var(--line);border-radius:28px;box-shadow:0 24px 60px rgba(23,20,15,.10);overflow:hidden;display:flex;flex-direction:column}
.bar{height:56px;flex:none;border-bottom:2px solid var(--line);display:flex;align-items:center;gap:10px;padding:0 24px;font:600 22px Inter,Tamil,sans-serif;color:var(--ink2)}
.bar i{width:14px;height:14px;border-radius:50%;background:#e4ddcf}.bar span{margin-left:14px}
.scr{flex:1;min-height:0;padding:40px 40px;display:flex;flex-direction:column;justify-content:center;gap:28px;overflow:hidden}
.msg{max-width:86%;border-radius:26px;padding:24px 30px;font:500 34px/1.4 Inter,Tamil,sans-serif}
.msg.u{align-self:flex-end;background:var(--ink);color:#fff;border-bottom-right-radius:6px}
.msg.a{align-self:flex-start;background:#f1ece2;color:var(--ink);border-bottom-left-radius:6px}
.msg.a b{font-weight:700}
.term{background:#14120e;color:#d8d2c4;font:600 30px/1.7 Mono,monospace}
.term .g{color:#7ee2a8}.term .d{color:#b9b2a3}
.row{display:flex;align-items:center;gap:24px;padding:26px 0;border-bottom:2px solid #f0ebe1;font:600 34px/1.3 Inter,Tamil,sans-serif}
.row:last-child{border:0}.row .k{width:56px;height:56px;border-radius:14px;background:#f1ece2;display:grid;place-items:center;font:800 28px Jakarta,Tamil,sans-serif;color:var(--accent);flex:none}
.img{flex:1;min-height:0;border-radius:24px;overflow:hidden;position:relative;background:#e9e3d6}
.img img{width:100%;height:100%;object-fit:cover;display:block}
.lab{position:absolute;left:20px;top:20px;background:var(--card);border-radius:999px;padding:10px 22px;font:700 26px Inter;color:var(--ink)}
.pill{align-self:flex-start;background:var(--accent);color:#fff;border-radius:999px;padding:12px 28px;font:800 28px/1 Jakarta,Tamil,sans-serif;letter-spacing:.04em}
.note{font:700 46px/1.1 Hand,cursive;color:var(--accent)}
.kw{align-self:center;background:var(--ink);color:#fff;border-radius:28px;padding:30px 72px;font:800 120px/1 Jakarta,Tamil,sans-serif;letter-spacing:-.02em}
.cmp{display:grid;grid-template-rows:auto auto;align-content:center;gap:28px;flex:1;min-height:0}
.box{border-radius:28px;padding:48px 52px;display:flex;flex-direction:column;justify-content:center;gap:22px}
.box.o{background:#efe9de}.box.n{background:var(--card);border:3px solid var(--ink)}
.box h3{font:800 46px/1.1 Jakarta,Tamil,sans-serif;display:flex;align-items:center;gap:16px}
.box .p{font-size:44px}
.src{flex:none;margin-top:22px;font:600 26px/1.3 Inter,Tamil,sans-serif;color:#6f685c}
.mark-x{color:var(--bad)}.mark-v{color:var(--good)}`;

// ==hi== highlighter, **bold**, *accent*. Everything else escaped.
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const md = s => esc(s).replace(/==(.+?)==/g, '<mark>$1</mark>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<em>$1</em>');
const img = src => {
  if (!src) return '';
  if (/^data:/.test(src)) return src;
  const p = path.resolve(baseDir, src);
  const ext = path.extname(p).slice(1).toLowerCase().replace('jpg', 'jpeg');
  return `data:image/${ext};base64,${fs.readFileSync(p).toString('base64')}`;
};
const LOGOS = require('@iconify-json/logos/icons.json');
const SI = require('simple-icons');
const logoSvg = (name) => { const i = LOGOS.icons[name]; if (!i) return null; return `<svg viewBox="0 0 ${i.width || LOGOS.width} ${i.height || LOGOS.height}" style="width:62%;height:62%">${i.body}</svg>`; };
const siSvg = (slug) => { const i = SI['si' + slug.charAt(0).toUpperCase() + slug.slice(1)]; if (!i) return null; return { hex: '#' + i.hex, svg: `<svg viewBox="0 0 24 24" style="width:56%;height:56%" fill="#fff"><path d="${i.path}"/></svg>` }; };
const tile = (t, size) => {
  if (t.logo && logoSvg(t.logo)) return `<div class="tile" style="width:${size}px;height:${size}px;background:#fff;border:2px solid var(--line)">${logoSvg(t.logo)}</div>`;
  if (t.si && siSvg(t.si)) { const x = siSvg(t.si); return `<div class="tile" style="width:${size}px;height:${size}px;background:${t.color || x.hex}">${x.svg}</div>`; }
  return tileMono(t, size);
};
const tileMono = (t, size) => `<div class="tile" style="width:${size}px;height:${size}px;font-size:${Math.round(size * (String(t.icon || '').length > 2 ? .3 : .42))}px;background:${t.color || '#17140f'}">${t.img ? `<img src="${img(t.img)}">` : esc(t.icon || '')}</div>`;

const N = spec.slides.length;
const top = i => `<div class="top"><div class="who">${AVATAR ? `<img src="${AVATAR}" style="width:48px;height:48px;border-radius:50%;object-fit:cover">` : '<div class="av">L</div>'}${esc(A.handle)}</div><div class="ct">${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}</div></div>`;
const bot = i => `<div class="bot"><div class="dots">${Array.from({ length: N }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>${i < N - 1 ? `<div class="next"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>` : '<div></div>'}</div>`;

const screen = sc => {
  if (!sc) return '';
  if (sc.type === 'image') return `<div class="img" style="margin-top:36px;${sc.fit === 'contain' ? `background:${sc.bg || '#1a1917'};display:flex;flex-direction:column;justify-content:center;padding-top:${sc.label ? 64 : 0}px` : ''}">${sc.label ? `<div class="lab">${esc(sc.label)}</div>` : ''}<img src="${img(sc.src)}" style="${sc.fit === 'contain' ? 'width:100%;height:100%;min-height:0;object-fit:contain;padding:20px' : ''}"></div>`;
  const title = sc.title ? `<span>${esc(sc.title)}</span>` : '';
  let inner = '';
  if (sc.type === 'chat') inner = (sc.messages || []).map(m => `<div class="msg ${m.from === 'user' ? 'u' : 'a'}">${md(m.text)}</div>`).join('');
  if (sc.type === 'terminal') inner = (sc.lines || []).map(l => `<div>${l.startsWith('$') ? `<span class="g">$</span>${esc(l.slice(1))}` : `<span class="d">${esc(l)}</span>`}</div>`).join('');
  if (sc.type === 'list') inner = (sc.rows || []).map((r, k) => { const o = typeof r === 'string' ? { text: r } : r; return `<div class="row"><div class="k">${k + 1}</div><div style="flex:1">${md(o.text)}</div>${(o.logos || []).length ? `<div style="display:flex;gap:10px;flex:none">${o.logos.map(t => tile(t, 56)).join('')}</div>` : ''}</div>`; }).join('');
  return `<div class="frame" style="margin-top:40px"><div class="bar"><i></i><i></i><i></i>${title}</div><div class="scr ${sc.type === 'terminal' ? 'term' : ''}">${inner}</div></div>`;
};

const T = {
  // Cover: progression bar chart of tool tiles ("gets better every swipe")
  coverProgression: s => {
    const n = s.items.length;
    const bars = s.items.map((t, k) => {
      const h = s.flat ? 70 : 22 + (78 * k) / (n - 1);
      const last = k === n - 1;
      return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:14px">
        ${tile(t, 74)}
        <div style="width:100%;height:${h}%;border-radius:14px 14px 0 0;background:${last ? 'var(--hi)' : `color-mix(in srgb,var(--ink) ${18 + 50 * k / (n - 1)}%,var(--paper))`}"></div>
        <div style="font:700 ${t.label ? 26 : 24}px Inter;color:var(--ink2)">${esc(t.label || k + 1)}</div></div>`;
    }).join('');
    return `<div class="body">
      ${s.tamil ? `<div class="ta" style="margin-top:40px">${md(s.tamil)}</div>` : s.pre ? `<div class="ta" style="margin-top:40px;font-family:Jakarta,Tamil,sans-serif;font-size:40px">${md(s.pre)}</div>` : '<div style="height:40px"></div>'}
      <h1 style="margin-top:12px">${md(s.title)}</h1>
      ${s.sub ? `<div class="sub" style="margin-top:24px">${md(s.sub)}</div>` : ''}
      <div style="flex:1;min-height:0;display:flex;gap:14px;align-items:flex-end;margin-top:48px;border-bottom:3px solid var(--ink);padding:0 4px">${bars}</div>
    </div>`;
  },
  // Cover: full photo with headline (for prompt/result posts)
  coverPhoto: s => s.align === 'bottom' ? `<div style="position:absolute;inset:0"><img src="${img(s.image)}" style="width:100%;height:100%;object-fit:cover;object-position:${s.pos || 'center top'}"><div style="position:absolute;inset:0;background:linear-gradient(rgba(10,9,7,0) 38%,rgba(10,9,7,.88) 72%)"></div></div>
    <div class="body" style="position:relative;color:#fff;justify-content:flex-end;padding-bottom:80px">
      ${s.pre ? `<div class="ta" style="font-family:Jakarta,Tamil,sans-serif;font-size:42px;color:var(--hi);margin-bottom:14px">${md(s.pre)}</div>` : ''}
      <h1 style="color:#fff;font-size:${s.size || 104}px;line-height:${spec.lang === 'ta' ? 1.32 : 1.12}">${md(s.title).replace(/<mark>/g, '<mark style="background:var(--hi);color:#17140f">')}</h1>
      ${s.sub ? `<div class="sub" style="margin-top:22px;color:#e9e3d6">${md(s.sub)}</div>` : ''}
    </div>` : `<div style="position:absolute;inset:0"><img src="${img(s.image)}" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;inset:0;background:linear-gradient(rgba(10,9,7,.72),rgba(10,9,7,0) 55%)"></div></div>
    <div class="body" style="position:relative;color:#fff">
      ${s.tamil ? `<div class="ta" style="margin-top:56px;color:var(--hi)">${md(s.tamil)}</div>` : '<div style="height:56px"></div>'}
      <h1 style="margin-top:8px;color:#fff;font-size:120px">${md(s.title).replace(/<mark>/g, '<mark style="background:none;color:var(--hi)">')}</h1>
    </div>`,
  // Cover: "Tool + Famous thing = Result"
  coverEquation: s => `<div class="body" style="justify-content:center">
      ${s.pre ? `<div class="ta" style="font-family:Jakarta,Tamil,sans-serif;font-size:40px;margin-bottom:8px">${md(s.pre)}</div>` : ''}
      <h1 style="font-size:96px">${md(s.title)}</h1>
      ${s.sub ? `<div class="sub" style="margin-top:28px">${md(s.sub)}</div>` : ''}
      <div style="display:flex;align-items:center;gap:${s.result ? 18 : 36}px;margin-top:${s.result ? 110 : 72}px">
        <div style="display:flex;flex-direction:column;align-items:center;gap:18px">${tile(s.left, s.result ? 220 : 240)}<div style="font:700 32px Inter">${esc(s.left.label)}</div></div>
        <div style="font:800 110px Jakarta;color:var(--ink2)">+</div>
        <div style="display:flex;flex-direction:column;align-items:center;gap:18px">${tile(s.right, s.result ? 220 : 240)}<div style="font:700 32px Inter">${esc(s.right.label)}</div></div>
        ${s.result ? `<div style="font:800 110px Jakarta;color:var(--ink2)">=</div><div style="display:flex;flex-direction:column;align-items:center;gap:18px">${tile(s.result, 220)}<div style="font:700 32px Inter;background:var(--hi);padding:2px 10px">${esc(s.result.label)}</div></div>` : ''}
      </div>
      ${s.note ? `<div class="note" style="margin-top:48px">${esc(s.note)}</div>` : ''}
    </div>`,
  // One tool per slide: icon, name, proof chip, benefit, screen
  tool: s => `<div class="body">
      <div style="display:flex;align-items:center;gap:28px;margin-top:44px">${tile(s, 112)}<div><div style="font:700 26px Mono,monospace;color:var(--ink2)">#${esc(s.num)}</div><h2>${md(s.name)}</h2></div></div>
      ${s.chip ? `<div class="chip" style="margin-top:28px"><i></i>${esc(s.chip)}</div>` : ''}
      <div class="p" style="margin-top:28px">${md(s.body)}</div>
      ${s.tamil ? `<div class="p" style="margin-top:12px;font-family:Tamil,Inter;font-weight:600;font-size:36px;color:var(--ink2)">${md(s.tamil)}</div>` : ''}
      ${screen(s.screen)}
    </div>`,
  // A team of installs: header + 2x3 grid of cards (icon, name, what it does, type tag)
  team: s => `<div class="body">
      <div style="display:flex;align-items:center;gap:24px;margin-top:34px">${tile(s, 96)}<div><div style="font:700 24px Mono,monospace;color:var(--ink2)">TEAM ${esc(s.num)} / 5</div><h2 style="font-size:68px">${md(s.name)}</h2></div></div>
      ${s.body ? `<div class="p" style="margin-top:16px;font-size:34px">${md(s.body)}</div>` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:26px">
        ${(s.items || []).map(it => `<div style="background:var(--card);border:2px solid var(--line);border-radius:22px;padding:18px 20px;display:flex;gap:16px;align-items:center;min-width:0">
          ${tile(it, 64)}
          <div style="min-width:0;flex:1"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><div style="font:800 27px/1.1 Jakarta,Tamil,sans-serif;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(it.name)}</div><div style="flex:none;font:700 17px/1 Mono,monospace;letter-spacing:.05em;color:${it.kind === 'Skill' ? 'var(--accent)' : it.kind === 'Plugin' ? '#2457ff' : 'var(--good)'};background:${it.kind === 'Skill' ? 'color-mix(in srgb,var(--accent) 12%,#fff)' : it.kind === 'Plugin' ? '#e8eeff' : '#e6f5ec'};border-radius:999px;padding:6px 10px">${esc((it.kind || '').toUpperCase())}</div></div>
          <div style="font:500 23px/1.3 Inter,Tamil,sans-serif;color:var(--ink2);margin-top:6px">${md(it.what)}</div></div>
        </div>`).join('')}
      </div>
      ${s.prompt ? `<div style="flex:1;min-height:0;margin-top:24px;background:var(--ink);border-radius:26px;padding:26px 30px;display:flex;flex-direction:column;justify-content:center;gap:14px;color:#fff">
        <div style="display:flex;align-items:center;gap:12px;font:700 22px Mono,monospace;letter-spacing:.08em;color:var(--hi)">${logoSvg('claude-icon') ? `<span style="width:30px;height:30px;display:inline-grid;place-items:center">${logoSvg('claude-icon').replace('62%','100%').replace('62%','100%')}</span>` : ''}TRY THIS PROMPT</div>
        <div style="font:600 31px/1.35 Inter,Tamil,sans-serif">“${md(s.prompt)}”</div>
        ${s.uses ? `<div style="font:600 23px Inter,Tamil,sans-serif;color:#b9b2a3">Uses: ${esc(s.uses)}</div>` : ''}
      </div>` : ''}
    </div>`,
  // Before / after pair, prompt gated behind comment
  beforeAfter: s => `<div class="body">
      <h2 style="margin-top:44px">${md(s.title)}</h2>
      ${s.body ? `<div class="p" style="margin-top:20px">${md(s.body)}</div>` : ''}
      <div style="flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:40px">
        <div class="img"><div class="lab">Before</div><img src="${img(s.before)}"></div>
        <div class="img"><div class="lab" style="background:var(--hi)">After</div><img src="${img(s.after)}"></div>
      </div>
      ${s.note ? `<div class="note" style="margin-top:24px;text-align:right">${esc(s.note)}</div>` : ''}
    </div>`,
  // A real use case: label, title, 2-line story, proof
  useCase: s => `<div class="body">
      <div class="pill" style="margin-top:44px">${esc(s.label)}</div>
      <h2 style="margin-top:24px">${md(s.title)}</h2>
      <div class="p" style="margin-top:20px">${md(s.body)}</div>
      ${screen(s.screen)}
    </div>`,
  // Numbered step with real screen and a handwritten pointer
  step: s => `<div class="body">
      <div class="pill" style="margin-top:44px">STEP ${esc(s.num)}</div>
      <h2 style="margin-top:24px">${md(s.title)}</h2>
      <div class="p" style="margin-top:20px">${md(s.body)}</div>
      ${s.note ? `<div style="display:flex;align-items:center;gap:12px;margin-top:20px;margin-left:24px"><svg width="70" height="60" viewBox="0 0 70 60" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"><path d="M6 6c10 30 30 42 56 44M50 38l12 12-16 6"/></svg><div class="note">${esc(s.note)}</div></div>` : ''}
      ${screen(s.screen)}
    </div>`,
  // Old way vs new way
  compare: s => `<div class="body">
      <h2 style="margin-top:44px;margin-bottom:44px">${md(s.title)}</h2>
      ${s.body ? `<div class="p" style="margin-top:-20px;margin-bottom:24px">${md(s.body)}</div>` : ''}
      <div class="cmp">
        <div class="box o"><h3><span class="${s.oldMark === '✓' ? 'mark-v' : 'mark-x'}">${esc(s.oldMark || '✕')}</span>${esc(s.oldLabel || 'Old way')}</h3><div class="p">${md(s.old)}</div></div>
        <div class="box n"><h3><span class="${s.newMark === '✕' || s.newMark === '!' ? 'mark-x' : 'mark-v'}">${esc(s.newMark || '✓')}</span>${esc(s.newLabel || 'New way')}</h3><div class="p">${md(s.new)}</div></div>
      </div>
    </div>`,
  // Last slide: recap grid + comment keyword + what they get
  cta: s => `<div class="body" style="align-items:stretch">
      ${s.items ? `<div style="display:grid;grid-template-columns:repeat(${s.items.length <= 7 ? s.items.length : 5},auto);justify-content:center;gap:18px;margin-top:64px">${s.items.map(t => tile(t, s.items.length <= 5 ? 140 : 104)).join('')}</div>` : ''}
      <div style="flex:1"></div>
      ${AVATAR ? `<div style="display:flex;align-items:center;justify-content:center;gap:24px;margin-bottom:40px"><img src="${AVATAR}" style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:4px solid var(--card);box-shadow:0 10px 30px rgba(23,20,15,.15)"><div><div style="font:800 40px/1.1 Jakarta,Tamil,sans-serif">${esc(A.name)}</div><div style="font:600 30px Inter;color:var(--ink2);margin-top:6px">${esc(A.handle)} · ${esc(A.tagline)}</div></div></div>` : ''}
      <div style="font:700 48px Jakarta;text-align:center">Comment</div>
      <div class="kw" style="margin-top:20px">${esc(s.keyword)}</div>
      <div class="p" style="text-align:center;margin-top:36px;padding:0 40px">${md(s.body)}</div>
      <div style="flex:1"></div>
      <div style="display:flex;justify-content:center;gap:20px">
        <div class="chip" style="align-self:center">↓ Save for later</div>
        <div class="chip" style="align-self:center">+ Follow ${esc(A.handle)}</div>
      </div>
    </div>`,
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  const files = [];
  for (let i = 0; i < N; i++) {
    const s = spec.slides[i];
    if (!T[s.type]) throw new Error(`Slide ${i + 1}: unknown type "${s.type}"`);
    const dark = s.type === 'coverPhoto';
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="s">${dark ? '' : top(i)}${T[s.type](s, i)}${s.source ? `<div class="src">${esc(s.source)}</div>` : ''}${dark ? '' : bot(i)}</div></body></html>`;
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const over = await page.evaluate(() => {
      const b = document.querySelector('.body'); if (!b) return false;
      return [...b.querySelectorAll('h1,h2,.p,.frame,.cmp')].some(el => el.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 2) || (document.querySelector('.frame') && document.querySelector('.frame').getBoundingClientRect().height < 260);
    });
    if (over) console.warn(`WARNING slide ${i + 1}: too much text, the screen or text is squeezed. Cut words.`);
    const f = path.join(outDir, `slide-${String(i + 1).padStart(2, '0')}.png`);
    await page.screenshot({ path: f });
    files.push(f);
  }
  const cols = Math.min(N, 5);
  const rows = Math.ceil(N / cols);
  const W = 324, H = 405, G = 24;
  const p2 = await browser.newPage({ viewport: { width: cols * W + (cols + 1) * G, height: rows * H + (rows + 1) * G } });
  await p2.setContent(`<body style="margin:0;background:#1b1914;display:grid;grid-template-columns:repeat(${cols},${W}px);gap:${G}px;padding:${G}px">${files.map(f => `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" style="width:${W}px;height:${H}px;border-radius:12px">`).join('')}</body>`);
  await p2.waitForTimeout(300);
  await p2.screenshot({ path: path.join(outDir, 'preview.png') });
  await browser.close();
  if (spec.caption) fs.writeFileSync(path.join(outDir, 'caption.txt'), spec.caption);
  console.log(`Rendered ${N} slides to ${outDir}`);
})();
