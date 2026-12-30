// ビルドした2種類（複数ファイル版と1枚HTML版）を開き、出撃できることとエラーがないことを確認する。
// 使い方: npm run build:all && node tests/build.js
const L = require('./lib.js'),
  path = require('path'),
  { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..');
const check = async (name, url) => {
  const { b, p, errs } = await L.page({ viewport: { width: 960, height: 540 } });
  // 3Dの表示に失敗した場合もエラーにする
  await p.goto(url);
  await p.waitForSelector('#menu:not([hidden]) #go', { timeout: 90000 });
  await p.click('#go', { timeout: 90000 });
  await p.waitForSelector('#game:not([hidden]) #hud', { timeout: 90000 });
  await p.waitForTimeout(3000);
  const hook = await p.evaluate(() => 'G' in window);
  await p.screenshot({ path: `${L.S}/build_${name}.png`, timeout: 60000 });
  await b.close();
  if (hook) errs.push('確認用の window.G が公開用のビルドに含まれています');
  console.log(name, errs.length ? '失敗: ' + errs.join(' / ') : '問題なし');
  return !errs.length;
};
(async () => {
  const { preview } = await import('vite');
  const s = await preview({ root: ROOT, logLevel: 'error', build: { outDir: 'dist/multi' }, preview: { port: 0 } });
  const r = [
    await check('multi', s.resolvedUrls.local[0]),
    await check('single', pathToFileURL(path.join(ROOT, 'dist/single/index.html')).href),
  ];
  await s.close();
  process.exit(r.every(Boolean) ? 0 : 1);
})();
