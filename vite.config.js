import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH: thư mục con khi đăng lên GitHub Pages, ví dụ /Aram-Mayhem-Wiki/.
export default defineConfig({ base: process.env.BASE_PATH || '/', plugins: [react()] });
