import { defineConfig, type Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import basicSsl from '@vitejs/plugin-basic-ssl';

const sRGBShim = '\nexport const sRGBEncoding = 3007;\n';

/** Patches three.module.js to restore sRGBEncoding removed in r167+.
 *  Runs in both build phases:
 *  - esbuildOptions.plugins → dep pre-bundling (dev mode)
 *  - transform hook         → Rollup production build  */
function threeCompatPlugin(): Plugin {
  return {
    name: 'three-srgb-compat',
    transform(code, id) {
      if (/three[\\/]build[\\/]three\.module\.js/.test(id)) {
        return { code: code + sRGBShim, map: null };
      }
      return null;
    },
  };
}

export default defineConfig({
  base: '/cobravida/',
  plugins: [
    threeCompatPlugin(),
    basicSsl(),
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
  assetsInclude: ['**/*.mind'],
  optimizeDeps: {
    exclude: ['mind-ar'],
    esbuildOptions: {
      plugins: [
        {
          name: 'three-srgb-compat',
          setup(build) {
            build.onLoad({ filter: /three\.module\.js$/ }, (args) => {
              const contents = readFileSync(args.path, 'utf8');
              return { contents: contents + sRGBShim, loader: 'js' };
            });
          },
        },
      ],
    },
  },
});
