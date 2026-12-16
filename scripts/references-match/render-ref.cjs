/* eslint-disable @typescript-eslint/no-require-imports */
// Vẽ khung đứng yên (frame đầu và cuối) của từng animation Iconly ra PNG 96px để so hình.
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path"); const sharp = require("sharp");
const ROOT = path.join(__dirname, "../../references/iconly-animations/");
const WORK = process.env.WORK || "/tmp/hl-match"; const OUT = WORK + "/iconly/"; fs.mkdirSync(OUT, { recursive: true });
const idx = JSON.parse(fs.readFileSync(ROOT + "index.json", "utf8"));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<div id="c" style="width:96px;height:96px"></div>');
  await p.addScriptTag({ path: require.resolve("lottie-web/build/player/lottie_svg.min.js") }).catch(async () => p.addScriptTag({ path: require.resolve("lottie-web/build/player/lottie.min.js") }));
  let n = 0;
  for (const a of idx.slice(0, Number(process.env.LIM || 1e9))) {
    const out = OUT + a.id + "-0.png"; if (fs.existsSync(out)) { n++; continue; }
    const data = fs.readFileSync(ROOT + a.file, "utf8");
    const svgs = await p.evaluate((d) => {
      const c = document.getElementById("c"); c.innerHTML = "";
      const an = lottie.loadAnimation({ container: c, renderer: "svg", loop: false, autoplay: false, animationData: JSON.parse(d) });
      const res = [];
      for (const f of [0, Math.max(0, an.totalFrames - 1)]) { an.goToAndStop(f, true); res.push(c.innerHTML); }
      an.destroy(); return res;
    }, data);
    for (let i = 0; i < 2; i++) {
      let s = svgs[i].replace(/ width="512" height="512"/, ' width="96" height="96"').replace(/ style="[^"]*"/, "");
      if (!/xmlns=/.test(s)) s = s.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
      try { await sharp(Buffer.from(s)).flatten({ background: "#fff" }).greyscale().png().toFile(OUT + a.id + "-" + i + ".png"); } catch (e) { if (n < 3) console.log("ERR", e.message, s.slice(0, 300)); }
    }
    if (++n % 500 === 0) console.log(n);
  }
  await b.close(); console.log("done", n);
})();
