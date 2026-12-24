import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export const pagesBase='/Sh1kami/';

export default defineConfig({
  base:pagesBase,
  plugins:[react()],
  build:{assetsInlineLimit:0},
});
