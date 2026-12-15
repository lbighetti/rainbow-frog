// every checkpoint in every level can be reached, one player. Run: node tests/coop/checkpoints-solo.js
const { chromium } = require('playwright'); const fs = require('fs');
const phaser = fs.readFileSync(require('path').join(__dirname, 'node_modules/phaser/dist/phaser.min.js'));
const port = process.argv[2] || 8000;
(async () => {
  const br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
  for (const st of ['1', 'w1-3', 'w2-3', 'w2-4', 'sewer', 'space', 'rock']) {
    const pg = await br.newPage({ viewport: { width: 800, height: 364 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.request().url().includes('phaser') ? r.fulfill({ body: phaser, contentType: 'text/javascript' }) : r.abort());
    await pg.goto(`http://127.0.0.1:${port}/?stage=${st}&nopick&debug`);
    await pg.waitForFunction(() => window.scene && window.scene.box, null, { timeout: 90000 }); await pg.waitForFunction(() => !window.scene.cut && window.scene.box.body.enable, null, { timeout: 120000 }); await pg.waitForTimeout(500);
    const n = await pg.evaluate(() => window.scene.cps.length), res = [];
    for (let i = 0; i < n; i++) {
      let got = false;
      for (let k = 0; k < 8 && !got; k++) { // keep putting the frog in the checkpoint for a few seconds (some levels have an intro)
        await pg.evaluate(i => { const s = window.scene, c = s.cps[i]; s.inv = 5000; s.box.body.reset(c.z.x, c.z.y); s.box.body.setVelocity(0, 0); }, i);
        await pg.waitForTimeout(400);
        got = await pg.evaluate(i => window.scene.cps[i].got === true, i);
      }
      res.push(got ? 'got' : 'MISSED');
    }
    console.log(String(port), (await pg.evaluate(() => window.scene.lvl)).padEnd(6), 'checkpoints:', res.join(' ') || '(none)', errs.length ? errs : '');
    await pg.close();
  }
  await br.close();
})();
