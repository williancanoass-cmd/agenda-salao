import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/** Gera o sw.js com a lista de todos os arquivos do app, para funcionar offline. */
function serviceWorker(): Plugin {
  return {
    name: 'gerar-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const publicos = fs
        .readdirSync('public', { recursive: true })
        .map(String)
        .filter((f) => fs.statSync(path.join('public', f)).isFile())
        .map((f) => f.split(path.sep).join('/'));
      const arquivos = ['./', ...Object.keys(bundle).filter((f) => !f.endsWith('.map')), ...publicos];
      const versao = Date.now().toString(36);
      const modelo = fs.readFileSync('sw-modelo.js', 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: modelo.replace('__VERSAO__', versao).replace('__ARQUIVOS__', JSON.stringify(arquivos)),
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  build: { target: ['es2020', 'safari15'], chunkSizeWarningLimit: 3000 },
});
