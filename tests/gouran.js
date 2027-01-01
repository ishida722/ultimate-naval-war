const L = require('./lib.js'), assert = require('node:assert/strict');
(async () => {
  const { b, p, errs } = await L.open({ viewport: { width: 844, height: 390 } },
    { game: 'base', kaiju: 'now', kj: 'gou', diff: 'normal' });
  try {
    await p.click('#go');
    await p.evaluate(async () => {
      const { stepKaiju } = await import('/src/game/kaiju.ts');
      const { game } = await import('/src/game/state.ts');
      for (let i = 0; !game.kj && i < 400; i++) stepKaiju(1/30);
      const k = game.kj;
      if (!k?.gouran || k.max !== 1092) throw Error('spawn');
      k.rise = 1;
      k.cd = 7;
      k.hp = k.max / 2 + 1;
      stepKaiju(1/30);
      if (k.enraged) throw Error('early rage');
      k.hp--;
      stepKaiju(1/30);
      if (!k.enraged || k.cd > 2 || k.cm.emissive.getHex() !== 0xff451c) throw Error('rage');
      k.pos.copy(game.P.pos); k.pos.z -= 62;
      k.sw = 0;
      stepKaiju(1/30);
      if (k.sw !== 2.3) throw Error('claws');
    });
    assert.deepEqual(errs, []);
    console.log('Gouran OK');
  } finally { await b.close(); }
})();
