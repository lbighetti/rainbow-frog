// two players in level 13 (Floating Islands), linked through a local PeerJS server, on the two test phones
const { chromium, devices } = require('playwright');
const { PeerServer } = require('peer');
const fs = require('fs'), path = require('path');
const NM = path.join(__dirname, 'node_modules');
const GAME = process.env.GAME || 'http://127.0.0.1:8000/';

const phaser = fs.readFileSync(path.join(NM, 'phaser/dist/phaser.min.js'));
const peerjs = fs.readFileSync(path.join(NM, 'peerjs/dist/peerjs.min.js'), 'utf8') + `
;(() => { const P = window.Peer; window.Peer = class extends P { constructor(id, o) { super(id, Object.assign({}, o, { host: '127.0.0.1', port: 9000, path: '/', secure: false })); window.__peerId = id; } }; })();`;

async function phone(br, name) {
  const d = devices[name];
  const ctx = await br.newContext({ ...Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'defaultBrowserType')) });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => {
    const u = r.request().url();
    if (u.includes('phaser')) return r.fulfill({ body: phaser, contentType: 'text/javascript' });
    if (u.includes('peerjs')) return r.fulfill({ body: peerjs, contentType: 'text/javascript' });
    return r.abort();
  });
  const pg = await ctx.newPage(); pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(String(e)));
  const cdp = await ctx.newCDPSession(pg); const v = d.viewport;
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: v.width, height: v.height, deviceScaleFactor: d.deviceScaleFactor, mobile: true, screenOrientation: { type: 'landscapePrimary', angle: 90 } });
  pg.shot = async f => { const s = await cdp.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(s.data, 'base64')); };
  return pg;
}

module.exports = async function setup(stage) {
  const STAGE = stage || process.env.STAGE || '13';
  if (!global.peerServer) global.peerServer = PeerServer({ port: 9000, path: '/', host: '127.0.0.1' }); // one for every game in this run
  const br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }); // the system Chrome, like tests/phones.py (or CHROME=path)
  const A = await phone(br, 'iPhone 11 landscape'), B = await phone(br, 'iPhone 16e landscape');
  await A.goto(GAME + `?stage=${STAGE}&nopick&debug`);
  await A.waitForFunction(() => window.scene && window.__peerId, null, { timeout: 90000 });
  const code = (await A.evaluate(() => window.__peerId)).replace('rainbowfrog-', '');
  await B.goto(GAME + `?join=${code}&debug`);
  await B.waitForFunction(() => document.querySelector('#menuNet').textContent.includes('Joined'), null, { timeout: 60000 });
  await B.waitForTimeout(500);
  await B.evaluate(() => document.querySelector('#pickGo').click());
  await B.waitForFunction(st => window.scene && window.scene.lvl === st && window.scene.friend, STAGES_ID(STAGE), { timeout: 60000 });
  await A.waitForFunction(() => window.scene.friend && window.scene.friend.seen, null, { timeout: 60000 });
  const close = async (exit = true) => { await br.close(); if (exit) process.exit(0); };
  return { A, B, br, close };
};
function STAGES_ID(s) { return { '13': 'space', '12': 'roach', '11': 'sewer', '9': 'w2-4' }[s] || s; }
