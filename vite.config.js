import { defineConfig } from 'vite';

// O caminho relativo ('./') garante que o build funcione tanto no GitHub Pages
// (subcaminho do repositório) quanto em servidores locais ou na Vercel/Netlify.
export default defineConfig({
  base: './',
});
