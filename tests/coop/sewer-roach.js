// two players in the Sewers (rainbow wings, the junk) and against the Giant Cockroach (x2 stomps, phases, bumps). Run: node tests/coop/sewer-roach.js
const setup = require('./coop');
const results = []; const check = (name, ok, info) => { results.push(ok); console.log(ok ? 'PASS' : 'FAIL', name, info !== undefined ? JSON.stringify(info) : ''); };
const sewer = async () => {
  const { A, B, close } = await setup('11');
  // both get the wings in the cutscene (it runs on each phone)
  await Promise.all([A, B].map(p => p.waitForFunction(() => window.scene.wings && !window.scene.cut, null, { timeout: 180000 })));
  check('both phones: wings after the unicorn cutscene, bar full', (await Promise.all([A, B].map(p => p.evaluate(() => window.scene.wingE)))).every(e => e > 0.99));
  // the host floats: the guest sees the host's wings
  await A.evaluate(() => { const s = window.scene; s.box.body.reset(300, 200); s.box.body.setVelocity(0, 0); window.inputS.barf = true; });
  await B.evaluate(() => { const s = window.scene; s.box.body.reset(420, 330); });
  await A.waitForTimeout(500);
  const seen = await B.evaluate(() => { const f = window.scene.friend; return !!(f && f.wing && f.wing.visible); });
  await A.shot('coop_sewer_A_floating.png'); await B.shot('coop_sewer_B_sees_A_wings.png');
  check("guest sees the host's wings while the host floats", seen);
  await A.evaluate(() => { window.inputS.barf = false; });
  await A.waitForTimeout(800);
  check("the wings go away when the host lands", await B.evaluate(() => !window.scene.friend.wing.visible));
  // a crate sinks under your partner too (on your screen)
  const ci = await A.evaluate(() => window.scene.movers.findIndex(m => m.kind === 'crate'));
  await B.evaluate(i => { const s = window.scene, m = s.movers[i]; s.inv = 99999; s.box.body.reset(m.x + m.w / 2, m.top - 20); }, ci);
  let sunk = 0; for (let k = 0; k < 40 && !sunk; k++) { await A.waitForTimeout(150); await B.evaluate(i => { const s = window.scene, m = s.movers[i], b = s.box.body; if (b.blocked.down || b.touching.down) return; if (b.bottom < s.SEA) b.reset(m.x + m.w / 2, m.top - 20); }, ci); sunk = await A.evaluate(i => window.scene.movers[i].sink || 0, ci); }
  const dbg = { A: await A.evaluate(i => { const s = window.scene, m = s.movers[i], f = s.friend; return { top: Math.round(m.top), x: Math.round(m.x), w: m.w, frX: Math.round(f.x), frB: Math.round(f.b), load: m.load }; }, ci), B: await B.evaluate(i => { const s = window.scene, m = s.movers[i], b = s.box.body; return { top: Math.round(m.top), x: Math.round(m.x), bx: Math.round(s.box.x), bottom: Math.round(b.bottom), down: b.blocked.down || b.touching.down, sink: m.sink, load: m.load }; }, ci) };
  check('a crate sinks on my screen when my partner stands on it', sunk > 0, { sink: Math.round(sunk), dbg });
  check('no page errors (sewer)', !A.errs.length && !B.errs.length, { A: A.errs, B: B.errs });
  await close(false);
};
const roach = async () => {
  const { A, B, close } = await setup('12');
  await Promise.all([A, B].map(p => p.waitForFunction(() => window.scene.boss && window.scene.boss.on, null, { timeout: 120000 })));
  check('the cockroach has 6 health, no rainbow button', (await A.evaluate(() => [window.scene.boss.hp, window.scene.power])).join() === '6,false');
  const flip = p => p.waitForFunction(() => window.scene.boss.state === 'flip' && window.scene.boss.hurtT <= 0 && window.scene.boss.hitN !== window.scene.boss.loopN, null, { timeout: 60000, polling: 30 });
  const stomp = p => p.evaluate(() => { const s = window.scene, B = s.boss; s.inv = 99999; s.box.body.reset(B.x, B.floor - B.H - 60); s.box.body.setVelocity(0, 300); });
  const hp = () => Promise.all([A, B].map(p => p.evaluate(() => window.scene.boss.hp)));
  const onFloor = p => p.evaluate(() => { const s = window.scene; s.inv = 99999; s.box.body.reset(s.boss.x > 480 ? 200 : 760, 400); });
  const onLedge = p => p.evaluate(() => { const s = window.scene; s.inv = 99999; s.box.body.reset(90, 250); });
  // 1) a plain stomp from the floor: 1
  await onFloor(A); await onFloor(B); await A.waitForTimeout(600);
  await flip(A); await onFloor(B); await A.evaluate(() => { window.scene.fromLedge = false; }); await stomp(A); await A.waitForTimeout(800);
  check('a stomp from the floor: -1 on both phones', (await hp()).join() === '5,5', await hp());
  // 2) teamwork: the guest keeps watch on a ledge while the host stomps: 2
  await onLedge(B); await B.waitForTimeout(1500);
  await flip(A); await onLedge(B); await A.evaluate(() => { window.scene.fromLedge = false; }); await stomp(A); await A.waitForTimeout(800);
  check('teamwork (partner on a ledge): -2 on both phones', (await hp()).join() === '3,3', await hp());
  // 3) a ledge dive by the guest: 2
  await onFloor(A); await onLedge(B); await B.waitForTimeout(1500);
  await flip(B); await B.evaluate(() => { window.scene.fromLedge = true; }); await stomp(B); await B.waitForTimeout(800);
  check('a ledge dive: -2 on both phones', (await hp()).join() === '1,1', await hp());
  check('phase 3 at 1 health (the flush)', await A.evaluate(() => window.scene.boss.phase) === 3);
  // 4) running into his shell: a bump, no heart lost
  await A.evaluate(() => { const s = window.scene; s.inv = 0; s.hearts = 3; s.updateHearts(); });
  await A.waitForFunction(() => ['run', 'rest'].includes(window.scene.boss.state), null, { timeout: 60000, polling: 30 });
  const bump = await A.evaluate(() => { const s = window.scene, B = s.boss; s.inv = 0; s.box.body.reset(B.x + 60, B.floor - 20); return new Promise(r => setTimeout(() => r({ hearts: s.hearts, vx: Math.round(s.box.body.velocity.x) }), 400)); });
  check('touching his shell bumps you away without losing a heart', bump.hearts === 3, bump);
  // 5) a bonked baby leaves a heart
  const baby = await A.evaluate(() => { const s = window.scene, B = s.boss; const img = s.add.image(300, B.floor - 14, 'roach').setScale(0.5); B.babies.push({ x: 300, img, t: 4000, alive: true }); s.inv = 3000; s.hearts = 2; s.updateHearts(); s.box.body.reset(300, B.floor - 62); s.box.body.setVelocity(0, 60); return new Promise(r => setTimeout(() => r(s.hearts), 700)); });
  check('a bonked baby leaves a heart (you bounce up into it: 2 -> 3 hearts)', baby === 3, { hearts: baby });
  await A.shot('coop_roach_A.png'); await B.shot('coop_roach_B.png');
  check('no page errors (cockroach)', !A.errs.length && !B.errs.length, { A: A.errs, B: B.errs });
  await close();
};
(async () => { if (!process.env.ONLY) await sewer(); await roach(); console.log(results.filter(Boolean).length + '/' + results.length + ' passed'); process.exit(results.every(Boolean) ? 0 : 1); })().catch(e => { console.error(e); process.exit(1); });
