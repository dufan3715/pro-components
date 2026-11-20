import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import dts from 'vite-plugin-dts';

const entry = path.resolve(__dirname, 'src/index.ts');

export default defineConfig({
  plugins: [
    vue(),
    dts({
      entryRoot: 'src',
      include: ['src'],
      compilerOptions: { declarationMap: true },
    }),
  ],
  build: {
    target: 'modules',
    outDir: 'es',
    minify: false,
    sourcemap: true,
    lib: {
      entry,
      formats: ['es'],
      // 样式产物文件名固定为 antdv-next-mobile-pro，intro 引用同名文件
      cssFileName: 'antdv-next-mobile-pro',
    },
    rollupOptions: {
      external: [
        'vue',
        '@antdv-next/mobile',
        /^@antdv-next\/mobile\/.*/,
        '@antdv-next/icons',
        '@qin-ui/pro-components-core',
      ],
      output: {
        format: 'es',
        dir: 'es',
        entryFileNames: '[name].js',
        intro: chunk => {
          if (chunk.name === 'index') {
            return `import "./antdv-next-mobile-pro.css";`;
          }
          return '';
        },
        globals: {
          vue: 'Vue',
          '@antdv-next/mobile': 'AntdvNextMobile',
        },
      },
    },
  },
});
