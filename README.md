# leninbuilds-carousels

Image hosting, renderer and auto-publishing for Lenin K's Instagram carousels on **@leninbuilds.ai** (Tamil/Tanglish) and **@buildwithlenin** (English).

**Golden rule:** nothing is posted until Lenin has seen the preview (`preview.png` + caption) **in the chat** and replied "post it" (or similar) to that preview. This applies even if his request already says "publish it": always show the preview first and wait. `publish.json` is only pushed after that approval.

## For a new Claude chat: the whole flow

1. **Attach this repo** with push access and clone it.
2. **Research the topic.** Verify every tool, price and claim against an official source. The design rules and research playbook live in the "Lenin Builds Carousels" design system: https://claude.ai/artifact/2pHLsA1C2zzPnhRXsjfk93 (see its playbook.md).
3. **Write a spec** (see `renderer/example-spec.json`) and render it:
   ```bash
   cd renderer && npm install
   node render.js path/to/spec.json path/to/out
   ```
   This writes `slide-01.png` …, `preview.png` (all slides in a grid) and `caption.txt`. Look at every slide and fix any warnings.
   If `npm install` pulls a Playwright whose browser isn't installed (cloud workspaces ship their own Chromium), point `require('playwright')` at the preinstalled one instead of running `playwright install`:
   ```bash
   G=$(cd / && node -e "console.log(require.resolve('playwright'))")
   printf "const M=require('module'),o=M._resolveFilename;M._resolveFilename=function(r,...a){return r==='playwright'?'%s':o.call(this,r,...a)}\n" "$G" > /tmp/pw.js
   node -r /tmp/pw.js render.js spec.json out
   ```
4. **Show Lenin `preview.png` and the caption.** Wait for "post it".
5. **Publish:** copy the slides to `posts/<YYYY-MM-DD-slug>/` and add `publish.json`:
   ```json
   {"account": "leninbuilds.ai", "approved": true, "approved_by": "Lenin (in chat, <date time>)", "caption": "..."}
   ```
   `account` is `leninbuilds.ai` or `buildwithlenin`. Commit and push to `main`.

   **To schedule it**, add `"publish_at": "2026-12-14T19:00:00+05:30"` (IST if no offset is given). Only add it after Lenin has approved the preview *and* given the time. A cron job checks every 15 minutes and posts it once the time has passed, so it can go out up to about 15–20 minutes late. To cancel before it posts, set `"approved": false` or delete the folder.
6. **Confirm:** the GitHub Action posts it and commits `posts/<slug>/result.json` with `"status": "published"` and the Instagram `permalink`, or `"status": "error"` with the reason. Read it at
   `https://raw.githubusercontent.com/Lenin-Zylen/leninbuilds-carousels/main/posts/<slug>/result.json`.
   The bot commits results, so pull or rebase before your next push.

## When Lenin sends a reference post or reel

1. **Analyse it:**
   - the hook
   - the format (list, steps, before/after…)
   - the slide count
   - the visual style
   - the proof used
   - the CTA keyword and its offer
   - the engagement, if visible
   For a video file, run `python3 tools/analyze_video.py reel.mp4` (install `faster-whisper` once per workspace). It saves the hook frames, one frame every 1.5 seconds and a timestamped transcript. Add `--lang ta` for Tamil.
2. **Make our own version** for the right account, in our design system. Don't copy their design, wording or list. Verify every item at its source, and drop or replace anything that can't be verified.
3. **Improve on it**, using the playbook: a stronger second hook, proof on every slide, and a DM offer the slides don't already give away.
4. **Show the preview and caption, then wait for "post it".** No exceptions.

## Repo layout

| Path | What |
| --- | --- |
| `posts/<slug>/` | Slides (`slide-01.png` …, 2 to 10 images, 1080 x 1350), `publish.json`, and the bot's `result.json` |
| `renderer/` | `render.js` (spec to slides), `story.js` (slides to 1080 x 1920 story frames), example specs, `package.json` |
| `assets/lenin-avatar.jpg` | Lenin's photo, used on every slide |
| `config.json` | Instagram user ID and Facebook Page ID per account (not secret) |
| `scripts/publish.py` | Publisher run by the Action |
| `.github/workflows/publish.yml` | The Action. It runs on a push of any `posts/*/publish.json`, on setup changes, or manually |
| `status/token-check.json` | Written on every run: whether the token can reach each account |

## Spec cheat sheet

Text markup: `==words==` gets the yellow highlighter, `**words**` bold, `*words*` the accent colour. The accent is orange for leninbuilds.ai and blue for buildwithlenin.

Slide types: `coverProgression`, `coverPhoto`, `coverEquation`, `tool`, `team`, `beforeAfter`, `useCase`, `step`, `compare`, `cta`. See `renderer/example-spec.json` (9-slide "30 add-ons" post) and `renderer/demo-spec.json`. Tiles take `logo` (an Iconify `logos` icon name, e.g. `google-gmail`), `si` (a Simple Icons slug), `img` (a path), or `icon` + `color` (a monogram).

What works, from the research:
- 7 to 9 slides
- a cover that shows the outcome
- slide 2 as a second hook
- proof on every slide: real logos, real screenshots
- a comment keyword whose DM offer isn't already on the slides
- one repeated layout

Never fake screenshots.

## Lessons from past posts

- **Re-check launch facts on posting day.** News moves fast. On 14 Dec the Claude Duet post first said "join the waitlist" from 25 Nov press; Anthropic had lifted the waitlist on 10 Dec. Lenin's Play Store screenshot caught it. Check the official page (Anthropic: claude.com) and the app store "What's new" before writing access or pricing lines, and date every source line.
- **Lenin's own screenshots are the best proof.** A store listing or in-app screen from his phone beats press quotes. Ask him for one (blur private details) when he has the app. Mock chats are allowed only with "Illustration" in the source line.
- **"Poster" = at least 2 slides.** The publisher needs 2 to 10 images, so a one-image poster ships as cover + one value slide, or as a short 5–6 slide carousel.
- **Fable review = score virality and reach separately.** Lenin's bar is 9.5. Tell him plainly when copy edits can't get there and why. Things that cap the score: stale news (over about a week), a product most viewers can't use (paid-only), no first-hand proof, a static post instead of a face reel, and a small account (@buildwithlenin about 50 followers).
- **Recurring review catches:** a cover without eye contact (only `lenin-hoodie.jpg` looks at the camera), the same cover look on both accounts, slide 2 that is fine print instead of a re-hook, red ✕ on a product that isn't bad (use `oldMark: "1"`, `newMark: "2"`), orphan words and highlights split across lines, list rows clipped at the card edge (4 rows is safe), the proof slide too late (put it at slide 3), and absolutes like "nothing goes out without your yes".
- **CTA keyword needs its DM asset first.** Write the guide as a Claude Doc, and have Lenin share it by link and set the comment-to-DM before or right after posting. Don't promise in the CTA anything the guide can't back up.
- **Approval is per account.** "Post in buildwithlenin, its good !" approves that account only; the other account's version stays unposted. Post the two accounts' versions of one topic at least 24 hours apart.

## Secret and token

- `META_TOKEN` (Settings → Secrets and variables → Actions): Lenin's never-expiring long-lived Meta user token for app **Zylen Social** (2375098469694326). It covers both Pages and both Instagram accounts. The workflow looks up each Page token itself. It is never stored in files, and no chat needs it.
- If `status/token-check.json` shows "cannot reach", renew it:
  1. Graph API Explorer → app Zylen Social → **Generate Access Token** → **Edit settings**.
  2. Tick all 3 businesses, both Pages and both Instagram accounts. Leave leninkarthi out.
  3. Keep `instagram_content_publish` on.
  4. Access Token Debugger → **Extend Access Token**.
  5. Paste the new token into `META_TOKEN`.

## Limits

- The Instagram API can't add music or the "shared post" sticker to stories. Lenin adds those in the app.
- `instagram_content_publish` is standard access, which works for accounts where Lenin has a role on the app.
- Instagram allows up to 100 API posts per account per day.
