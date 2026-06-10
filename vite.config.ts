//@ts-nocheck
//@ts-ignore
import { defineConfig } from "vite";
//@ts-ignore
import react from "@vitejs/plugin-react";


//@ts-ignore
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from 'node:url'
import fs from 'fs'
import path from 'path'

export default defineConfig({
  plugins: [
    react(), 
    tailwindcss(),
    {
      name: 'copy-web-config',
      closeBundle() {
        // Copy web.config to dist folder after build
        const webConfigPath = path.resolve(process.cwd(), 'web.config');
        const distPath = path.resolve(process.cwd(), 'dist', 'web.config');
        
        try {
          if (fs.existsSync(webConfigPath)) {
            fs.copyFileSync(webConfigPath, distPath);
            console.log('\n✅ web.config automatically copied to dist folder');
          } else {
            console.warn('\n⚠️  web.config not found in project root, skipping copy');
          }
        } catch (error) {
          console.error('\n❌ Failed to copy web.config:', error.message);
        }
      }
    }
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});