// @ts-check
// Immutable-asset cache for GitHub Pages static snapshot: caches content-hashed media/* and assets/*
// without caching HTML, JSON, feeds, or sw.js itself so news and layout updates reach readers at once.

/**
 * @typedef {Event & { waitUntil(promise: Promise<unknown>): void }} SWExtendableEvent
 * @typedef {SWExtendableEvent & { request: Request; respondWith(response: Response | Promise<Response>): void }} SWFetchEvent
 * @typedef {{
 *   location: Location;
 *   registration: { scope: string };
 *   clients: { claim(): Promise<void> };
 *   skipWaiting(): Promise<void>;
 *   addEventListener(type: "install" | "activate", listener: (event: SWExtendableEvent) => void): void;
 *   addEventListener(type: "fetch", listener: (event: SWFetchEvent) => void): void;
 * }} SWScope
 */

const sw = /** @type {SWScope} */ (/** @type {unknown} */ (self));
const SCOPE_PATH = new URL(sw.registration.scope).pathname;
const CACHE_SCOPE = encodeURIComponent(SCOPE_PATH);
const CACHE_PREFIX = `gamesnews-immutable-${CACHE_SCOPE}-`;
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const MAX_ENTRIES = 600;
const MEDIA_PREFIX = `${SCOPE_PATH}media/`;
const ASSETS_PREFIX = `${SCOPE_PATH}assets/`;
const HASHED_ASSET = /-[a-zA-Z0-9_-]{8,}\.(?:css|js|svg|woff2)$/;

/** @param {URL} url */
function isImmutable(url) {
  if (url.origin !== sw.location.origin) return false;
  if (url.pathname.startsWith(MEDIA_PREFIX)) return !url.search;
  return url.pathname.startsWith(ASSETS_PREFIX) && HASHED_ASSET.test(url.pathname) && !url.search;
}

/** @type {Promise<void> | null} */
let trimming = null;
let trimPending = false;

/** @param {Cache} cache */
function trimCache(cache) {
  if (trimming) {
    trimPending = true;
    return trimming;
  }
  trimming = (async () => {
    do {
      trimPending = false;
      const keys = await cache.keys();
      const excess = keys.length - MAX_ENTRIES;
      for (let i = 0; i < excess; i++) {
        const key = keys[i];
        if (key) await cache.delete(key);
      }
    } while (trimPending);
  })().finally(() => {
    trimming = null;
  });
  return trimming;
}

sw.addEventListener("install", (event) => {
  event.waitUntil(sw.skipWaiting());
});

sw.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      ))
      .catch(() => {})
      .then(() => sw.clients.claim()),
  );
});

sw.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  /** @type {URL} */
  let url;
  try { url = new URL(event.request.url); } catch { return; }
  if (!isImmutable(url)) return;
  event.respondWith(
    caches.open(CACHE_NAME).catch(() => null).then(async (cache) => {
      if (!cache) return fetch(event.request);
      const hit = await cache.match(event.request).catch(() => undefined);
      if (hit) return hit;
      const response = await fetch(event.request);
      if (response.ok && response.type === "basic") {
        event.waitUntil(cache.put(event.request, response.clone()).then(() => trimCache(cache)).catch(() => {}));
      }
      return response;
    }),
  );
});
