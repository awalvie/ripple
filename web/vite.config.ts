import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

// Writes sw.js with the list of built files, so the app works offline after the first visit.
function serviceWorker(): Plugin {
  return {
    name: 'ripple-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle).filter((f) => f !== 'index.html'), ...readdirSync('public')];
      const hash = createHash('sha256').update(files.join());
      hash.update(readFileSync('index.html'));
      for (const f of readdirSync('public')) hash.update(readFileSync(`public/${f}`));
      const source = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace("['__FILES__']", JSON.stringify(['/', ...files.map((f) => `/${f}`)]));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
      // Git keeps the empty folder, so the Go server compiles before the first web build.
      this.emitFile({ type: 'asset', fileName: '.gitkeep', source: '' });
    },
  };
}

export default defineConfig({
  plugins: [svelte(), serviceWorker()],
  // The server forbids data: URLs for scripts and fonts, so never inline files.
  build: { assetsInlineLimit: 0, emptyOutDir: true },
});
