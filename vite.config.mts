import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 複数ファイル版は dist/multi、1枚HTML版（vite build --mode single）は dist/single に出力する
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    // 読み込み失敗時の案内を残しつつ、ゲーム本体とThree.jsをHTMLから並行取得する。
    plugins: single ? [viteSingleFile()] : [{
      name: 'preload-game',
      apply: 'build',
      transformIndexHtml(_, { bundle }) {
        return Object.values(bundle ?? {})
          .filter(file => file.type === 'chunk' && !file.isEntry &&
            (file.name === 'app' || file.name === 'three'))
          .map(file => ({
            tag: 'link',
            attrs: { rel: 'modulepreload', crossorigin: true, href: './' + file.fileName },
          }));
      },
    }],
    build: {
      outDir: single ? 'dist/single' : 'dist/multi',
      emptyOutDir: true,
      // three.js は1つで500KBを超えるため、警告の基準を上げる
      chunkSizeWarningLimit: 900,
      rolldownOptions: single
        ? {}
        : { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }] } } },
    },
  };
});
