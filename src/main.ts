// ゲームの入口。読み込みに失敗した場合は、準備中の画面に案内を表示する
import('./app')
  .then(async () => {
    // 確認用スクリプトが使う window.G。開発サーバーだけで有効になり、公開用のビルドには含まれない
    if (import.meta.env.DEV) await import('./testing');
  })
  .catch(e => {
    const load = document.getElementById('load');
    if (load) load.textContent = 'ゲームの読み込みに失敗しました。通信状況を確認して、再読み込みしてください。';
    throw e;
  });
