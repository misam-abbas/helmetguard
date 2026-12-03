// Downloads the detector's files (the AI runtime and the two models, about 25 MB) here rather than
// letting ONNX Runtime fetch them. A dropped connection is retried, the page can show how far the
// download got, and the browser keeps a copy, so later analyses need no network for them.

export class DownloadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DownloadError";
  }
}

/** The browser cache that keeps the detector's files between visits. */
export const DETECTOR_CACHE = "helmetguard-detector";

/** Bytes received so far and the file's size, 0 while the size is unknown. */
export type OnBytes = (loaded: number, total: number) => void;

export type DownloadOptions = {
  /** Where the copy is kept. Leave out for the browser's Cache Storage; null keeps no copy. */
  cacheStorage?: CacheStorage | null;
  onProgress?: OnBytes;
  attempts?: number;
  fetcher?: typeof fetch;
  pause?: (ms: number) => Promise<void>;
};

const browserCaches = (): CacheStorage | null => (typeof caches === "undefined" ? null : caches);
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const base = () => (typeof location === "undefined" ? "http://localhost/" : location.href);

/**
 * The file's bytes: the browser's saved copy under `cacheKey` when there is one, otherwise a fresh
 * download from `url`, tried up to `attempts` times, with a copy saved for next time.
 */
export async function downloadFile(url: string, cacheKey: string, label: string, options: DownloadOptions = {}): Promise<Uint8Array> {
  const { onProgress, attempts = 3, fetcher = fetch, pause = sleep } = options;
  const cache = await openCache(options.cacheStorage === undefined ? browserCaches() : options.cacheStorage);

  const saved = cache ? await cache.match(cacheKey).catch(() => undefined) : undefined;
  if (saved) {
    const bytes = new Uint8Array(await saved.arrayBuffer());
    onProgress?.(bytes.byteLength, bytes.byteLength);
    return bytes;
  }

  let problem = "";
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetcher(url);
      if (!response.ok) throw new Error(`the server answered ${response.status}`);
      const bytes = await readAll(response, onProgress);
      if (cache) await keep(cache, cacheKey, bytes);
      return bytes;
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
      onProgress?.(0, 0);
      if (attempt < attempts) await pause(1000 * attempt);
    }
  }
  throw new DownloadError(
    `Couldn’t download ${label} after ${attempts} tries (${problem}). Check the internet connection and try again. ` +
      "If a download manager such as IDM is installed, turn off its browser extension for this site.",
  );
}

/** Forgets the saved copies, so the next analysis downloads fresh files. */
export async function clearDetectorCache(cacheStorage: CacheStorage | null = browserCaches()): Promise<void> {
  try {
    await cacheStorage?.delete(DETECTOR_CACHE);
  } catch {
    // Nothing saved, or the browser blocks the cache: either way nothing to clear.
  }
}

async function openCache(cacheStorage: CacheStorage | null): Promise<Cache | null> {
  if (!cacheStorage) return null;
  try {
    return await cacheStorage.open(DETECTOR_CACHE);
  } catch {
    return null; // Private windows and some settings block the cache; the files are then downloaded each time.
  }
}

async function readAll(response: Response, onProgress?: OnBytes): Promise<Uint8Array> {
  // A compressed response's Content-Length counts compressed bytes, so its size is unknown here.
  const total = response.headers.get("content-encoding") ? 0 : Number(response.headers.get("content-length")) || 0;
  if (!response.body) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    onProgress?.(bytes.byteLength, bytes.byteLength);
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress?.(loaded, total);
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  onProgress?.(loaded, loaded);
  return bytes;
}

async function keep(cache: Cache, cacheKey: string, bytes: Uint8Array): Promise<void> {
  try {
    await cache.put(cacheKey, new Response(new Blob([bytes as Uint8Array<ArrayBuffer>])));
    // Drop the copies of older versions of the same file.
    const key = new URL(cacheKey, base());
    for (const request of await cache.keys()) {
      const other = new URL(request.url, base());
      if (other.pathname === key.pathname && other.href !== key.href) await cache.delete(request);
    }
  } catch {
    // A full or blocked cache only means the next analysis downloads the file again.
  }
}
