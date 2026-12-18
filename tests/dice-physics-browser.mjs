// Exercise the actual canvas, including the labels painted on the winning
// faces. This runs independently of the campaign server and its randomizer.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const browser = await createRequire(import.meta.url)('playwright').chromium.launch({
  channel: 'chrome', headless: true,
});
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/dice-physics.mjs' || path === '/sheet-style.mjs' || path === '/fonts/cinzel.woff2')
      return route.fulfill({ path: fileURLToPath(new URL('../public' + path, import.meta.url)) });
    return route.fulfill({ contentType: 'text/html', body: `
      <style>@font-face{font-family:Cinzel;src:url('/fonts/cinzel.woff2');font-weight:400 900}
      canvas{width:320px;height:230px;background:#163d34}</style><canvas></canvas>` });
  });
  await page.goto('http://dice.test/');
  await page.evaluate(async () => {
    await document.fonts.load('bold 100px Cinzel');
    const { throwDice } = await import('./dice-physics.mjs');
    const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
    const original = ctx.fillText;
    const painted = [];
    ctx.fillText = function (text, ...args) {
      if (this.fillStyle === '#fff7df') {
        const { e, f } = this.getTransform();
        if (!(e > 0 && e < canvas.width && f > 0 && f < canvas.height))
          throw Error('Winning number outside the canvas');
        painted.push(text);
      }
      return original.call(this, text, ...args);
    };
    for (const sides of [4, 6, 8, 10, 12, 20, 100, 13]) {
      for (let value = 1; value <= sides; value++) {
        painted.length = 0;
        const cancel = throwDice(canvas, [{ sides, value }], { reducedMotion: true });
        const expected = sides === 100
          ? [String(Math.floor(value / 10) % 10) + '0', String(value % 10)]
          : [String(value)];
        if ([...new Set(painted)].sort().join() !== expected.sort().join())
          throw Error('d' + sides + ' rolled ' + value + ', drew ' + painted);
        cancel();
      }
    }
    painted.length = 0;
    const twenty = Array.from({ length: 20 }, (_, i) => ({ sides: 20, value: i + 1 }));
    let calls = 0;
    const cancel = throwDice(canvas, twenty, { reducedMotion: true, onSettle: () => calls++ });
    await Promise.resolve();
    if (new Set(painted).size !== 20 || calls !== 1 || canvas.width !== 640 || canvas.height !== 460)
      throw Error('Bad mobile roll or device pixel ratio');
    painted.length = 0;
    canvas.style.width = '800px';
    canvas.style.height = '440px';
    const tick = () => new Promise(requestAnimationFrame);
    await tick();
    await tick();
    if (canvas.width !== 1600 || canvas.height !== 880 || new Set(painted).size !== 20 || calls !== 1)
      throw Error('Resize changed the result or repeated the callback');
    cancel();
    ctx.fillText = original;
    const pair = [{ sides: 6, value: 3 }, { sides: 6, value: 6 }];
    const count = () => calls++;
    throwDice(canvas, pair, { onSettle: count })();
    throwDice(canvas, pair, { reducedMotion: true, onSettle: count })();
    const detached = canvas.cloneNode();
    document.body.append(detached);
    throwDice(detached, pair, { onSettle: count });
    detached.remove();
    const snapshots = new Set();
    const stop = throwDice(canvas, pair, { onSettle: count });
    for (const ms of [220, 320, 340, 800]) {
      await new Promise((resolve) => setTimeout(resolve, ms));
      snapshots.add(canvas.toDataURL());
    }
    if (snapshots.size < 3 || calls !== 2) throw Error('Tumble, cancellation or callback failed');
    stop();
  });
  assert.deepEqual(errors, []);
  console.log('PASS polyhedral faces, percentiles, animation, DPR, resize and cancellation');
} finally {
  await browser.close();
}
