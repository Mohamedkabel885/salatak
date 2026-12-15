import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// The phone build: the same app as the site, with every asset relative, because inside the WebView
// the origin is not a domain root.
function relativeAssets(): Plugin {
    return {
        name: 'salatak-relative-assets',
        enforce: 'post',
        generateBundle(_options, bundle) {
            for (const item of Object.values(bundle)) {
                if (item.type === 'asset' && item.fileName.endsWith('.css')) {
                    item.source = String(item.source)
                        .replace(/url\((['"]?)\/fonts\//g, 'url($1../fonts/')
                        .replace(/url\((['"]?)\/audio\//g, 'url($1../audio/');
                }
                if (item.type === 'chunk') {
                    item.code = item.code
                        .replace(/(['"])\/audio\//g, '$1audio/')
                        .replace(/(['"])\/icons\//g, '$1icons/')
                        .replace(/(['"])\/fonts\//g, '$1fonts/')
                        .replace(/(['"])\/favicon\.ico/g, '$1favicon.ico');
                }
            }
        },
    };
}

export default defineConfig({
    root: here('./web'),
    base: './',
    publicDir: here('./web/public'),
    define: { 'import.meta.env.VITE_HASH_ROUTER': JSON.stringify('1') },
    plugins: [react(), relativeAssets()],
    resolve: {
        alias: [
            { find: /^@instinct\/files$/, replacement: here('./web-kit/files.tsx') },
            { find: /^@app\//, replacement: here('./app') + '/' },
        ],
    },
    build: {
        // Same split as the site: the reader takes the page text only, and the fold index that
        // search needs stays out of the way until search is opened.
        rollupOptions: {
            output: {
                manualChunks(id: string) {
                    if (id.includes('/data/pages')) return 'mushaf-pages';
                    if (id.includes('/data/quranFold') || id.includes('/lib/quranSearch')) return 'quran-search';
                    // The small modules the search index borrows belong to everyone else too.
                    if (id.includes('/lib/quran.ts') || id.includes('/data/quran.ts') || id.includes('/data/pageIndex')) return 'quran-core';
                    return undefined;
                },
            },
        },
        outDir: here('./dist'),
        emptyOutDir: true,
        target: 'es2020',
    },
});
