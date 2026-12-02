import { globSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = resolve(import.meta.dirname, 'src');
const htmlInputs = globSync(['index.html', 'demos/**/demo.html'], { cwd: root })
  .sort()
  .map((file) => resolve(root, file));

export default defineConfig({
  root,
  base: './',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: ['chrome107', 'edge107', 'firefox104', 'safari16'],
    rolldownOptions: {
      input: htmlInputs,
    },
  },
});
