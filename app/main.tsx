import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from '@instinct/files';
import { App } from './App';
import './style.css';

// A crash in this viewer shows only a generic notice, so the message is written into the page
// title as well: that makes the real error readable instead of guessed at.
window.addEventListener('error', (event) => {
    document.title = `ERR: ${event.message || 'unknown'}`;
});
window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason as { message?: string } | undefined;
    document.title = `REJ: ${reason?.message ?? String(event.reason)}`;
});

// The viewer builds its own <head>, so the tab icon, the home-screen icon and the icon set the
// browser asks for are declared here instead of in an index.html this project does not have.
// A manifest file cannot ship: this host serves only images, fonts, audio, video and documents,
// and a manifest built as a data: URL would point the home-screen app at the preview link, which
// does not survive. So the icon set and the apple touch icon are declared directly.
// One mark: the mihrab with the crescent. The crescent alone carries the 16 and 32 pixel tab
// sizes, where the arch would blur into a smudge.
function installIcons() {
    const head = document.head;
    const has = (rel: string, href: string) =>
        Array.from(head.querySelectorAll<HTMLLinkElement>(`link[rel="${rel}"]`)).some((el) => el.getAttribute('href') === href);
    const link = (rel: string, href: string, attrs: Record<string, string> = {}) => {
        if (has(rel, href)) return;
        const el = document.createElement('link');
        el.rel = rel;
        el.href = href;
        Object.keys(attrs).forEach((name) => el.setAttribute(name, attrs[name]));
        head.appendChild(el);
    };
    link('icon', '/favicon.ico', { sizes: 'any' });
    link('icon', '/icons/icon-16.png', { type: 'image/png', sizes: '16x16' });
    link('icon', '/icons/icon-32.png', { type: 'image/png', sizes: '32x32' });
    link('icon', '/icons/icon-48.png', { type: 'image/png', sizes: '48x48' });
    link('icon', '/icons/icon-96.png', { type: 'image/png', sizes: '96x96' });
    link('icon', '/icons/icon-192.png', { type: 'image/png', sizes: '192x192' });
    link('apple-touch-icon', '/icons/icon-180.png', { sizes: '180x180' });
    if (!head.querySelector('meta[name="theme-color"]')) {
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.content = '#0f5b46';
        head.appendChild(meta);
    }
}

installIcons();

createRoot(document.getElementById('root')!).render(<FileRouter><App /></FileRouter>);
