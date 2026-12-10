// Story frames: 1080x1920, one per carousel slide. Usage: node story.js <slidesDir> <outDir>
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [src, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const FS = path.join(__dirname, 'node_modules/@fontsource');
const font = (fam, w, f) => `@font-face{font-family:${fam};font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(FS, f)).toString('base64')})}`;
const css = [font('Jakarta', 800, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2'), font('Inter', 600, 'inter/files/inter-latin-600-normal.woff2'), font('Mono', 600, 'jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')].join('');
const b64 = f => 'data:image/' + (f.endsWith('.jpg') ? 'jpeg' : 'png') + ';base64,' + fs.readFileSync(f).toString('base64');
const avatar = b64(path.join(__dirname, '../assets/lenin-avatar.jpg'));
const slides = fs.readdirSync(src).filter(f => /^slide-\d+\.png$/.test(f)).sort();
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  for (let i = 0; i < slides.length; i++) {
    await p.setContent(`<style>${css}*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:#f6f2ea;font-family:Inter;color:#17140f;overflow:hidden}</style>
    <div style="position:absolute;top:150px;left:90px;right:90px;display:flex;align-items:center;justify-content:space-between">
      <div style="display:flex;align-items:center;gap:18px"><img src="${avatar}" style="width:76px;height:76px;border-radius:50%;object-fit:cover"><div style="font:800 38px Jakarta">@leninbuilds.ai</div></div>
      <div style="background:#f0531c;color:#fff;font:800 30px Jakarta;letter-spacing:.06em;padding:14px 26px;border-radius:999px">NEW POST</div></div>
    <img src="${b64(path.join(src, slides[i]))}" style="position:absolute;left:90px;top:300px;width:900px;height:1125px;border-radius:32px;box-shadow:0 40px 90px rgba(23,20,15,.22)">
    <div style="position:absolute;left:90px;right:90px;top:1500px;font:800 66px/1.05 Jakarta;letter-spacing:-.03em">All 9 slides are <span style="background:linear-gradient(transparent 52%,#ffd23f 52%)">on my feed</span></div>
    <div style="position:absolute;left:90px;right:90px;top:1660px;font:600 36px/1.35 Inter;color:#5c564c">Comment <b style="color:#17140f">TEAM</b> on the post for my top 5 + prompts</div></div>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(out, `f${String(i + 1).padStart(2, '0')}.png`) });
  }
  await b.close();
  console.log('frames:', slides.length);
})();
