// 確認用スクリプトの共通部分。
// Vite の開発サーバーでゲームを開く。開発サーバーでは src/testing.ts が window.G（内部の状態と関数）を用意する。
// 画像の出力先は tests/out/。
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '..'),
  OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
exports.S = OUT;
const ARGS = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader'];
// エラーと警告を表示しながら、ページを1つ用意する
const page = async o => {
  const b = await chromium.launch({ args: ARGS }),
    c = await b.newContext(o),
    p = await c.newPage(),
    errs = [];
  const log = (t, m) => {
    errs.push(m);
    console.log(t, m.slice(0, 900));
  };
  p.on('pageerror', e => log('ERR', e.message));
  p.on('console', m => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall|fonts|ERR_FAILED/.test(m.text())) log(m.type(), m.text());
  });
  await p.route('https://fonts.*/**', r => r.abort());
  return { b, p, errs };
};
exports.page = page;
exports.open = async (o, cfg) => {
  const { createServer } = await import('vite');
  // 複数のスクリプトを同時に実行できるように、空いているポートを使う
  const s = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
  await s.listen();
  const { b, p, errs } = await page(o),
    close = b.close.bind(b);
  b.close = async () => {
    await close();
    await s.close();
  };
  if (cfg) await p.addInitScript(c => localStorage.setItem('unw', JSON.stringify(c)), cfg);
  await p.goto(s.resolvedUrls.local[0]);
  await p.waitForFunction(() => window.G, null, { timeout: 30000 });
  return { b, p, errs };
};
