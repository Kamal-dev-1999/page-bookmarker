import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
// ESM equivalent of __dirname
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
/**
 * Custom plugin to copy manifest.json from public to dist folder.
 * This ensures the manifest is included in the build output with proper structure.
 */
var copyManifestPlugin = function () { return ({
    name: 'copy-manifest',
    generateBundle: function () {
        var manifestPath = path.resolve(__dirname, 'public/manifest.json');
        var manifest = fs.readFileSync(manifestPath, 'utf-8');
        this.emitFile({
            type: 'asset',
            fileName: 'manifest.json',
            source: manifest,
        });
    },
}); };
export default defineConfig({
    plugins: [react(), copyManifestPlugin()],
    build: {
        // Enable sourcemaps for production debugging
        sourcemap: 'hidden', // Keep maps but don't reference them in production
        rollupOptions: {
            // Define our required Chrome Extension entry points
            input: {
                content: 'src/content/index.tsx',
                background: 'src/background/index.ts',
            },
            output: {
                // Enforce output naming to match manifest.json exactly (no hash)
                entryFileNames: 'src/[name]/index.js',
                chunkFileNames: 'assets/[name].[ext]',
                assetFileNames: 'assets/[name].[ext]',
            },
        },
        // Optimize for extension size
        minify: 'terser',
        terserOptions: {
            compress: {
                drop_console: false, // Keep console for debugging in extension context
            },
        },
    },
});
