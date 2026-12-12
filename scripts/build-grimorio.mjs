import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { build as esbuild } from 'esbuild';
import { createBaseSeedsPayload } from '../src/utils/base-config.ts';

const ROOT = process.cwd();
const STYLES_PATH = path.join(ROOT, 'scripts/template/styles.css');
const APP_JS_PATH = path.join(ROOT, 'scripts/template/app.js');
const TRAINING_JS_PATH = path.join(ROOT, 'scripts/template/training.js');
const NOTIF_SRC = path.join(ROOT, 'src/utils/notifications.ts');
const BRIDGE_SRC = path.join(ROOT, 'src/firebase-bridge.ts');
const OUT_BRIDGE = path.join(ROOT, 'firebase-bridge.bundle.js');
const OUT_INDEX = path.join(ROOT, 'index.html');
const OUT_PUBLIC = path.join(ROOT, 'public/grimorio-refactored.html');
const OUT_FAVICON_ROOT = path.join(ROOT, 'favicon.svg');
const OUT_FAVICON_PUBLIC = path.join(ROOT, 'public/favicon.svg');
const MOTION_DIR = path.join(ROOT, 'public/assets/motion');

const EMOJI_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu;

const SIGNAL_REPLACEMENTS = [
  [/▂▄▆█\s*\(4\s*-\s*Crítico\)/gi, 'N4 · Crítico'],
  [/▂▄▆\s*\(3\s*-\s*Alto\)/gi, 'N3 · Alto'],
  [/▂▄\s*\(2\s*-\s*Medio\)/gi, 'N2 · Medio'],
  [/▂\s*\(1\s*-\s*Bajo\)/gi, 'N1 · Bajo'],
  [/★★★★\s*\(A\s*-\s*Primaria\/Verificada\)/gi, 'Nivel A · Primaria/Verificada'],
  [/★★★☆\s*\(B\s*-\s*Medio Riguroso\)/gi, 'Nivel B · Medio Riguroso'],
  [/★★☆☆\s*\(C\s*-\s*Contrastar sesgo\)/gi, 'Nivel C · Contrastar sesgo'],
  [/★☆☆☆\s*\(D\s*-\s*Opinión\/Ruido\)/gi, 'Nivel D · Opinión/Ruido'],
  [/▪▪▪▪\s*\(4\s*-\s*Ley propia\)/gi, '4/4 · Ley propia'],
  [/▪▪▪▫\s*\(3\s*-\s*Sólida\)/gi, '3/4 · Sólida'],
  [/▪▪▫▫\s*\(2\s*-\s*En prueba\)/gi, '2/4 · En prueba'],
  [/▪▫▫▫\s*\(1\s*-\s*Hipótesis\)/gi, '1/4 · Hipótesis'],
];

function stripEmoji(str) {
  let out = String(str);
  for (const [re, rep] of SIGNAL_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  return out
    .replace(EMOJI_RE, '')
    .replace(/[▂▄▆█★☆▪▫]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeDeep(val) {
  if (typeof val === 'string') return stripEmoji(val);
  if (Array.isArray(val)) return val.map(sanitizeDeep);
  if (val && typeof val === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(val)) o[k] = sanitizeDeep(v);
    return o;
  }
  return val;
}

/* ==================== DETERMINISTIC PNG ICON GENERATOR (PWA) ==================== */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const tBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([tBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePngRgba(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    raw[rowOff] = 0;
    rgba.copy(raw, rowOff + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSeg(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const len2 = vx * vx + vy * vy || 1e-6;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return Math.hypot(dx, dy);
}

function renderGrimorioIconPng(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size * 0.5;
  const cornerR = maskable ? 0 : size * 0.24;

  // Book strokes defined in normalized [-1, 1] icon coordinate space
  // For maskable, scale inside central 64% safe zone (18% padding on every edge)
  const iconScale = maskable ? 0.56 : 0.72;
  const segs = [
    // Spine
    [0, -0.44, 0, 0.52, 0.085],
    // Left page outer + top + bottom
    [-0.78, -0.58, -0.78, 0.36, 0.085],
    [-0.78, -0.58, -0.22, -0.56, 0.085],
    [-0.22, -0.56, 0, -0.44, 0.085],
    [-0.78, 0.36, -0.22, 0.38, 0.085],
    [-0.22, 0.38, 0, 0.52, 0.085],
    // Right page outer + top + bottom
    [0.78, -0.58, 0.78, 0.36, 0.085],
    [0.78, -0.58, 0.22, -0.56, 0.085],
    [0.22, -0.56, 0, -0.44, 0.085],
    [0.78, 0.36, 0.22, 0.38, 0.085],
    [0.22, 0.38, 0, 0.52, 0.085],
    // Left text lines
    [-0.56, -0.24, -0.24, -0.18, 0.06],
    [-0.56, 0.04, -0.24, 0.1, 0.06],
    // Right text lines
    [0.24, -0.18, 0.56, -0.24, 0.06],
    [0.24, 0.1, 0.56, 0.04, 0.06],
  ];

  const aa = 1.6 / (size * 0.5 * iconScale);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Rounded-rect SDF for non-maskable
      let bgAlpha = 1;
      if (!maskable) {
        const dx = Math.abs(x + 0.5 - half) - (half - cornerR);
        const dy = Math.abs(y + 0.5 - half) - (half - cornerR);
        const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - cornerR;
        bgAlpha = Math.max(0, Math.min(1, 0.5 - outside));
      }
      if (bgAlpha <= 0) {
        rgba[idx + 3] = 0;
        continue;
      }

      // Diagonal violet gradient (#7458DC -> #9E87FF -> #684DC8)
      const g = (x + y) / (2 * size);
      let r, gr, b;
      if (g < 0.5) {
        const t = g / 0.5;
        r = 116 + (158 - 116) * t;
        gr = 88 + (135 - 88) * t;
        b = 220 + (255 - 220) * t;
      } else {
        const t = (g - 0.5) / 0.5;
        r = 158 + (104 - 158) * t;
        gr = 135 + (77 - 135) * t;
        b = 255 + (200 - 255) * t;
      }

      // Subtle top inner border rim for non-maskable icons
      if (!maskable) {
        const dx = Math.abs(x + 0.5 - half) - (half - cornerR);
        const dy = Math.abs(y + 0.5 - half) - (half - cornerR);
        const sd = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - cornerR;
        if (sd > -size * 0.025 && sd < 0) {
          const rim = 0.24;
          r = r + (255 - r) * rim;
          gr = gr + (255 - gr) * rim;
          b = b + (255 - b) * rim;
        }
      }

      // Book glyph coverage in normalized space
      const nx = (x + 0.5 - half) / (half * iconScale);
      const ny = (y + 0.5 - half) / (half * iconScale);
      let ink = 0;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const d = distToSeg(nx, ny, s[0], s[1], s[2], s[3]) - s[4];
        const cov = Math.max(0, Math.min(1, 0.5 - d / aa));
        if (cov > ink) ink = cov;
        if (ink >= 1) break;
      }

      // Blend #0B0B10 ink over gradient
      const fr = r * (1 - ink) + 11 * ink;
      const fg = gr * (1 - ink) + 11 * ink;
      const fb = b * (1 - ink) + 16 * ink;

      rgba[idx] = Math.round(fr);
      rgba[idx + 1] = Math.round(fg);
      rgba[idx + 2] = Math.round(fb);
      rgba[idx + 3] = Math.round(bgAlpha * 255);
    }
  }
  return encodePngRgba(size, size, rgba);
}

const baseSeeds = createBaseSeedsPayload();
const seedsBlock = [];

for (const [name, payload] of Object.entries(baseSeeds)) {
  const clean = sanitizeDeep(payload);
  const serialized = JSON.stringify(clean);
  if (EMOJI_RE.test(serialized)) {
    throw new Error(`Remaining emoji detected in ${name}`);
  }
  seedsBlock.push(`const ${name}=${serialized};`);
}

const embeddedMotion = {};
if (fs.existsSync(MOTION_DIR)) {
  for (const file of fs.readdirSync(MOTION_DIR).sort()) {
    if (!file.endsWith('.svg')) continue;
    const id = file.slice(0, -4);
    const rawSvg = fs.readFileSync(path.join(MOTION_DIR, file), 'utf8').trim();
    const compactSvg = rawSvg.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ');
    embeddedMotion[id] = `data:image/svg+xml;base64,${Buffer.from(compactSvg, 'utf8').toString('base64')}`;
  }
}
const motionAssetsJs = `const TRN_EMBEDDED_MOTION=${JSON.stringify(embeddedMotion)};`;

// Bundle pure notification core directly from src/utils/notifications.ts (zero logic duplication)
const notifBundleRes = await esbuild({
  entryPoints: [NOTIF_SRC],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'GrimorioNotifCore',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
});
const notifCoreJs = notifBundleRes.outputFiles[0].text.trim();

const css = fs.readFileSync(STYLES_PATH, 'utf8');
const appJs = fs.readFileSync(APP_JS_PATH, 'utf8');
const trainingJs = fs
  .readFileSync(TRAINING_JS_PATH, 'utf8')
  .replace('/* __MOTION_ASSETS_PLACEHOLDER__ */', motionAssetsJs);

const finalJs = appJs
  .replace('/* __NOTIF_CORE_PLACEHOLDER__ */', notifCoreJs)
  .replace('/* __SEEDS_PLACEHOLDER__ */', seedsBlock.join('\n'))
  .replace('/* __TRAINING_PLACEHOLDER__ */', trainingJs);

// Syntax-check generated inline JS before emitting HTML
const tmpJs = path.join(ROOT, '.tmp-grimorio-check.js');
fs.writeFileSync(tmpJs, finalJs, 'utf8');
try {
  execFileSync(process.execPath, ['--check', tmpJs], { stdio: 'inherit' });
} finally {
  fs.unlinkSync(tmpJs);
}

const BOOK_LOGO_SVG = `<svg class="book-logo" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g class="bk-left"><path d="M12 6.5C10.1 4.9 7.5 4.4 4 4.8v12.8c3.5-.4 6.1.1 8 1.7"/><line x1="6.6" y1="8.8" x2="9.4" y2="9.3" stroke-width="1.3" opacity="0.7"/><line x1="6.6" y1="12.2" x2="9.4" y2="12.7" stroke-width="1.3" opacity="0.7"/></g><g class="bk-right"><path d="M12 6.5c1.9-1.6 4.5-2.1 8-1.7v12.8c-3.5-.4-6.1.1-8 1.7"/><line x1="14.6" y1="9.3" x2="17.4" y2="8.8" stroke-width="1.3" opacity="0.7"/><line x1="14.6" y1="12.7" x2="17.4" y2="12.2" stroke-width="1.3" opacity="0.7"/></g><path class="bk-page" d="M12 6.5c1.6-1.3 3.7-1.7 6.5-1.5v11.6c-2.8-.2-4.9.2-6.5 1.5z" fill="currentColor" fill-opacity="0.22"/><line class="bk-spine" x1="12" y1="6.5" x2="12" y2="19.3"/></svg>`;

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7458DC"/><stop offset="52%" stop-color="#9E87FF"/><stop offset="100%" stop-color="#684DC8"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><rect x="1" y="1" width="62" height="62" rx="15" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2"/><g transform="translate(11 11) scale(1.75)" fill="none" stroke="#0B0B10" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10.1 4.9 7.5 4.4 4 4.8v12.8c3.5-.4 6.1.1 8 1.7"/><line x1="6.6" y1="9.2" x2="9.4" y2="9.7" stroke-width="1.5" opacity="0.78"/><line x1="6.6" y1="12.6" x2="9.4" y2="13.1" stroke-width="1.5" opacity="0.78"/><path d="M12 6.5c1.9-1.6 4.5-2.1 8-1.7v12.8c-3.5-.4-6.1.1-8 1.7"/><line x1="14.6" y1="9.7" x2="17.4" y2="9.2" stroke-width="1.5" opacity="0.78"/><line x1="14.6" y1="13.1" x2="17.4" y2="12.6" stroke-width="1.5" opacity="0.78"/><line x1="12" y1="6.5" x2="12" y2="19.3"/></g></svg>`;
const FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(FAVICON_SVG)}`;

const PWA_MANIFEST = JSON.stringify(
  {
    id: './',
    name: 'Grimorio — Recolector de Datos',
    short_name: 'Grimorio',
    description:
      'Sistema personal de recolección de datos, planeación estratégica, hábitos, entrenamiento y notificaciones configurables.',
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'portrait-primary',
    theme_color: '#0B0B10',
    background_color: '#0B0B10',
    lang: 'es',
    categories: ['productivity', 'lifestyle', 'health'],
    icons: [
      {
        src: './pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: './pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: './pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  null,
  2
);

const SERVICE_WORKER_JS = `/* Grimorio PWA & Notification Service Worker */
const CACHE_NAME = 'grimorio-pwa-v1';
const STATIC_ASSETS = [
  './manifest.webmanifest',
  './favicon.svg',
  './pwa-192x192.png',
  './pwa-512x512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('./index.html') || caches.match('./'))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'SHOW_NOTIFICATION' && msg.payload) {
    const p = msg.payload;
    const opts = {
      body: p.body || '',
      icon: './pwa-192x192.png',
      badge: './pwa-192x192.png',
      tag: p.tag || 'grimorio-alert',
      renotify: true,
      silent: !!p.silent,
      data: {
        tab: p.tab || 'hoy',
        url: p.url || './'
      }
    };
    if (Array.isArray(p.vibrate) && p.vibrate.length) {
      opts.vibrate = p.vibrate;
    }
    event.waitUntil(self.registration.showNotification(p.title || 'Grimorio', opts));
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};
  const tab = data.tab || 'hoy';
  const targetUrl = new URL('./#tab=' + encodeURIComponent(tab), self.registration.scope).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          client.postMessage({ type: 'NOTIF_NAV', tab });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
`;

function renderHtmlDocument(includeFirebaseBridge) {
  const bridgeTag = includeFirebaseBridge
    ? '\n<script type="module" data-firebase-bridge="1" src="/src/firebase-bridge.ts" onerror="window.__grimorioLoadFallbackBridge&&window.__grimorioLoadFallbackBridge()"></script>'
    : '';
  const iconTags = includeFirebaseBridge
    ? `<meta name="theme-color" content="#0B0B10">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Grimorio">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}">
<link rel="alternate icon" type="image/svg+xml" href="./favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">`
    : `<meta name="theme-color" content="#0B0B10">
<link rel="icon" type="image/svg+xml" href="${FAVICON_DATA_URI}">`;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Grimorio — Recolector de Datos</title>
<meta name="description" content="Sistema personal de recolección de datos, planeación estratégica, hábitos, biblioteca y estudio lírico diseñado bajo la Ley de Hick y revelación progresiva.">
<meta property="og:title" content="Grimorio — Recolector de Datos">
<meta property="og:description" content="Sistema personal de recolección de datos, planeación estratégica, hábitos, biblioteca y estudio lírico diseñado bajo la Ley de Hick y revelación progresiva.">
<meta property="og:type" content="website">
${iconTags}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@400;600;700&display=swap" rel="stylesheet">
<style>
${css}
</style>
</head>
<body${includeFirebaseBridge ? ' data-auth="loading"' : ''}>
<div class="auth-gate" id="authGate" role="region" aria-label="Acceso privado con cuenta de Google"></div>
<div class="shell" id="shell"${includeFirebaseBridge ? ' aria-hidden="true"' : ''}>
  <div class="sb-backdrop" data-a="sbClose" aria-hidden="true"></div>
  <aside class="sb" id="sidebar" aria-label="Navegación principal">
    <div class="sb-top">
      <a href="#top" class="brand" data-a="nav" data-tab="pan" data-mv="pan">
        <span class="brand-mark" aria-hidden="true">
          ${BOOK_LOGO_SVG}
        </span>
        <span class="brand-name">Grimorio</span>
      </a>
    </div>
    <nav class="sb-nav" id="sbNav"></nav>
    <div class="sb-prof" id="sbProf"></div>
    <div class="sb-foot">
      <button type="button" class="sb-btn" data-a="openModal" data-m="notifications" data-testid="sb-notif-btn" title="Configurar notificaciones en PC y celular">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        <span class="sb-foot-lbl">Notificaciones</span>
      </button>
      <button type="button" class="sb-btn sb-ai" data-a="openAiFill" data-target="auto" data-testid="sb-ai-btn" title="Analizar un archivo Excel o tabla con IA para rellenar campos automáticamente">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3v4"/><path d="M21 5h-4"/><path d="M5 17v4"/><path d="M7 19H3"/></svg>
        <span class="sb-foot-lbl">Asistente IA</span>
      </button>
      <button type="button" class="sb-btn" data-a="exportExcel" title="Descargar toda la información en un libro de Excel (.xlsx)">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/><line x1="12" y1="10" x2="12" y2="19"/></svg>
        <span class="sb-foot-lbl">Exportar Excel</span>
      </button>
      <button type="button" class="sb-btn" data-a="exportHtml" title="Descargar archivo HTML autocontenido">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        <span class="sb-foot-lbl">Exportar HTML</span>
      </button>
      <button type="button" class="sb-btn" data-a="sbToggle" id="sbToggleBot" aria-label="Colapsar menú lateral" aria-expanded="true" title="Colapsar menú lateral">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
        <span class="sb-foot-lbl" id="sbToggleLbl">Colapsar menú</span>
      </button>
    </div>
  </aside>

  <div class="workspace">
    <header class="topbar">
      <div class="tb-left">
        <button type="button" class="ib mob-menu" data-a="sbOpen" aria-label="Abrir menú lateral">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <a href="#top" class="brand mob-brand" data-a="nav" data-tab="pan" data-mv="pan" aria-label="Grimorio">
          <span class="brand-mark" aria-hidden="true">${BOOK_LOGO_SVG}</span>
        </a>
        <div class="crumb" id="crumb"></div>
      </div>
      <div class="tb-mid">
        <span class="moon-wrap" id="mn"></span>
        <span class="meta-sep" aria-hidden="true">·</span>
        <span class="dt-txt" id="dt"></span>
      </div>
      <div class="tb-right">
        <div class="prog-mini" title="Progreso de hábitos y rutinas de hoy">
          <div class="ring" id="ring" role="img" aria-label="Progreso del día"><span id="pct">0%</span></div>
          <div class="prog-meta"><small>Progreso hoy</small><b id="pctMeta">0/0</b></div>
        </div>
        <button type="button" class="ib notif-bell" id="notifBellBtn" data-a="openModal" data-m="notifications" data-testid="notif-bell-btn" aria-label="Configurar notificaciones" title="Notificaciones en PC y celular">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span class="notif-dot" id="notifDot" aria-hidden="true"></span>
        </button>
        <button type="button" class="ib mob-prof-btn" id="mobProfBtn" data-a="openModal" data-m="profiles" aria-label="Gestionar perfiles" title="Perfiles" hidden></button>
        <div id="topCta"></div>
      </div>
    </header>

    <main class="content" id="v"></main>
  </div>
  <nav class="mob-nav" id="mobNav" aria-label="Navegación rápida móvil"></nav>
</div>

<div class="modal-bg" id="modalBg" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
  <div class="modal" id="modalBox"></div>
</div>
<div id="notifBannerHost" class="notif-host" aria-live="polite"></div>
<div id="toast" role="status" aria-live="polite"></div>

<script>
${finalJs}
</script>${bridgeTag}
</body>
</html>
`;
}

const html = renderHtmlDocument(true);
const standaloneHtml = renderHtmlDocument(false);

// Final strict check: zero emojis outside regex literals in JS!
const htmlWithoutRegex = html.replace(/\/\[\\u\{1F300\}[^/]+\/gu/g, '');
if (EMOJI_RE.test(htmlWithoutRegex)) {
  const matches = htmlWithoutRegex.match(EMOJI_RE);
  throw new Error(`Emoji leaked into final HTML: ${[...new Set(matches)].join(', ')}`);
}

// Privacy check: ensure no personal routine or biometric strings leak into the public base bundle
const FORBIDDEN_PRIVATE_MARKERS = [
  '7 Campanas',
  'Ruta de cicla',
  'Paradismo de manos',
  'Parada de manos',
  'Baby Freeze',
  'Chair Freeze',
  'Corta plumas',
  'Cabeza a manos',
  'cronopost',
  '61.25',
  '76.56',
];
for (const marker of FORBIDDEN_PRIVATE_MARKERS) {
  if (html.includes(marker) || standaloneHtml.includes(marker)) {
    throw new Error(`Private routine marker leaked into public base bundle: ${marker}`);
  }
}

// Emit PWA PNG icons (192x192, 512x512, maskable 512x512) to BOTH root and /public/
const icon192 = renderGrimorioIconPng(192, false);
const icon512 = renderGrimorioIconPng(512, false);
const iconMaskable512 = renderGrimorioIconPng(512, true);
for (const dir of [ROOT, path.join(ROOT, 'public')]) {
  fs.writeFileSync(path.join(dir, 'pwa-192x192.png'), icon192);
  fs.writeFileSync(path.join(dir, 'pwa-512x512.png'), icon512);
  fs.writeFileSync(path.join(dir, 'pwa-maskable-512x512.png'), iconMaskable512);
  fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), PWA_MANIFEST, 'utf8');
  fs.writeFileSync(path.join(dir, 'sw.js'), SERVICE_WORKER_JS, 'utf8');
}

fs.writeFileSync(OUT_FAVICON_ROOT, FAVICON_SVG, 'utf8');
fs.writeFileSync(OUT_FAVICON_PUBLIC, FAVICON_SVG, 'utf8');
fs.writeFileSync(OUT_INDEX, html, 'utf8');
fs.writeFileSync(OUT_PUBLIC, standaloneHtml, 'utf8');

if (fs.existsSync(BRIDGE_SRC)) {
  await esbuild({
    entryPoints: [BRIDGE_SRC],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2020'],
    minify: true,
    outfile: OUT_BRIDGE,
  });
}

console.log(
  `Built Grimorio HTML + PWA assets successfully: ${OUT_INDEX} (${html.length} bytes), ${OUT_PUBLIC} (${standaloneHtml.length} bytes)`
);
