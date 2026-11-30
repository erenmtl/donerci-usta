import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

export default defineConfig({
  base: './',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    target: 'es2022'
  },
  plugins: [
    {
      name: 'write-nojekyll',
      closeBundle() {
        const docsDir = path.resolve(process.cwd(), 'docs');
        if (fs.existsSync(docsDir)) {
          fs.writeFileSync(path.join(docsDir, '.nojekyll'), '', 'utf-8');
        }
      }
    }
  ],
  server: {
    port: 5173
  }
});
