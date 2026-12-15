// two players in level 13: checkpoints are shared, and 'out of hearts' sends you to the right place. Run: node tests/coop/checkpoints.js
const setup = require('./coop');
const st = p => p.evaluate(() => { const s = window.scene; return { x: Math.round(s.box.x), cps: s.cps.map(c => c.got ? 1 : 0).join(''), safeX: s.safe && s.safe.x, hearts: s.hearts, out: !!s.out }; });
const put = (p, i, dx = 0) => p.evaluate(([i, dx]) => { const s = window.scene, c = s.cps[i]; s.inv = 3000; s.box.body.reset(c.z.x + dx, c.z.y); s.box.body.setVelocity(0, 0); }, [i, dx]);
const putX = (p, x) => p.evaluate(x => { const s = window.scene; s.inv = 3000; const g = s.segs.find(g => x >= g.x && x <= g.x + g.w); s.box.body.reset(x, g.top - 60); s.box.body.setVelocity(0, 0); }, x);
const kill = p => p.evaluate(() => { const s = window.scene; s.inv = 0; s.shield = false; s.hearts = 1; s.hurt(s.box.x - 50); });
const results = []; const check = (name, ok, info) => { results.push([ok, name]); console.log(ok ? 'PASS' : 'FAIL', name, info ? JSON.stringify(info) : ''); };
(async () => {
  const { A, B, close } = await setup(); const W = ms => A.waitForTimeout(ms);
  const cpX = await A.evaluate(() => window.scene.cps.map(c => c.spawn.x));
  // guest reaches checkpoint 1 first
  await put(B, 0); await W(1500);
  let a = await st(A), b = await st(B);
  check('guest reaches checkpoint 1: guest has it', b.cps === '100' && b.safeX === cpX[0], b);
  check('guest reaches checkpoint 1: host gets it too', a.cps === '100' && a.safeX === cpX[0], a);
  check('host keeps its own hearts (no free heart for the one who did not touch it)', a.hearts === 3, a);
  // host reaches checkpoints 2 and 3
  await put(A, 1); await W(1200); await put(A, 2); await W(1500);
  a = await st(A); b = await st(B);
  check('host reaches 2 and 3: both have all three', a.cps === '111' && b.cps === '111', { a: a.cps, b: b.cps });
  check('restart point is checkpoint 3 on both phones', a.safeX === cpX[2] && b.safeX === cpX[2], { a: a.safeX, b: b.safeX });
  // guest goes back and touches checkpoint 1 again: restart point stays at the furthest
  await put(B, 0, 20); await W(1000); b = await st(B);
  check('touching an earlier checkpoint keeps the furthest restart point', b.safeX === cpX[2], b);
  // guest out of hearts, host still in: guest pops back next to the host
  await putX(B, cpX[1]); await W(800); await kill(B); await W(500);
  b = await st(B); check('guest out of hearts while host plays: guest is out', b.out, b);
  await W(4500); a = await st(A); b = await st(B);
  check('3 s later the guest is back next to the host', !b.out && Math.abs(b.x - a.x) < 150 && b.hearts === 3, { a: a.x, b });
  // both out: both go back to checkpoint 3
  await putX(A, cpX[1] + 100); await putX(B, cpX[1]); await W(800);
  await kill(B); await W(400); await kill(A); await W(2500);
  a = await st(A); b = await st(B);
  check('both out: both back at checkpoint 3', Math.abs(a.x - cpX[2]) < 120 && Math.abs(b.x - cpX[2]) < 120 && !a.out && !b.out, { a, b });
  await A.shot('coop_A_iPhone11.png'); await B.shot('coop_B_iPhone16e.png');
  check('no page errors', !A.errs.length && !B.errs.length, { A: A.errs, B: B.errs });
  console.log(results.filter(r => r[0]).length + '/' + results.length + ' passed'); await close();
})().catch(e => { console.error(e); process.exit(1); });
