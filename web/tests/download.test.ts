import { describe, expect, it, vi } from "vitest";
import { loadingText } from "../src/lib/detect/analyzer";
import { DownloadError, downloadFile } from "../src/lib/detect/download";

const absolute = (key: string) => new URL(key, "http://localhost/").href;

/** Just enough of the browser's Cache Storage for these tests. */
class FakeCache {
  entries = new Map<string, Uint8Array>();
  async match(key: string) {
    const bytes = this.entries.get(absolute(key));
    return bytes ? new Response(new Blob([bytes as Uint8Array<ArrayBuffer>])) : undefined;
  }
  async put(key: string, response: Response) {
    this.entries.set(absolute(key), new Uint8Array(await response.arrayBuffer()));
  }
  async keys() {
    return [...this.entries.keys()].map((url) => new Request(url));
  }
  async delete(request: Request) {
    return this.entries.delete(request.url);
  }
}

class FakeStorage {
  cache = new FakeCache();
  async open() {
    return this.cache;
  }
  async delete() {
    return true;
  }
}

const storageOf = (fake: FakeStorage) => fake as unknown as CacheStorage;
const noPause = async () => {};

describe("downloadFile", () => {
  it("uses the browser's saved copy without downloading", async () => {
    const fake = new FakeStorage();
    await fake.cache.put("/models/a.onnx?v=1", new Response(new Uint8Array([1, 2, 3])));
    const fetcher = vi.fn();
    const bytes = await downloadFile("/models/a.onnx", "/models/a.onnx?v=1", "the model", { cacheStorage: storageOf(fake), fetcher });
    expect([...bytes]).toEqual([1, 2, 3]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("tries again after a dropped download, then keeps a copy", async () => {
    const fake = new FakeStorage();
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(new Response(new Uint8Array([4, 5]), { headers: { "content-length": "2" } }));
    const pauses: number[] = [];
    const progress: Array<[number, number]> = [];
    const bytes = await downloadFile("/ort/runtime.wasm", "/ort/runtime.wasm?v=1", "the runtime", {
      cacheStorage: storageOf(fake),
      fetcher,
      pause: async (ms) => void pauses.push(ms),
      onProgress: (loaded, total) => progress.push([loaded, total]),
    });
    expect([...bytes]).toEqual([4, 5]);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(pauses).toEqual([1000]);
    expect(progress.at(-1)).toEqual([2, 2]);
    expect(await fake.cache.match("/ort/runtime.wasm?v=1")).toBeDefined();
  });

  it("gives up with advice when every try fails", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    const attempt = downloadFile("/ort/runtime.wasm", "", "the detector’s AI runtime", { cacheStorage: null, fetcher, pause: noPause });
    await expect(attempt).rejects.toBeInstanceOf(DownloadError);
    await expect(downloadFile("/ort/runtime.wasm", "", "the detector’s AI runtime", { cacheStorage: null, fetcher, pause: noPause })).rejects.toThrow(
      /^Couldn’t download the detector’s AI runtime after 3 tries \(the server answered 503\)\..*IDM/,
    );
    expect(fetcher).toHaveBeenCalledTimes(6);
  });

  it("keeps only the newest saved version of each file", async () => {
    const fake = new FakeStorage();
    await fake.cache.put("/models/a.onnx?v=old", new Response(new Uint8Array([9])));
    await fake.cache.put("/models/b.onnx?v=old", new Response(new Uint8Array([8])));
    const fetcher = vi.fn().mockResolvedValue(new Response(new Uint8Array([1])));
    await downloadFile("/models/a.onnx", "/models/a.onnx?v=new", "the model", { cacheStorage: storageOf(fake), fetcher });
    const kept = (await fake.cache.keys()).map((r) => new URL(r.url)).map((u) => u.pathname + u.search).sort();
    expect(kept).toEqual(["/models/a.onnx?v=new", "/models/b.onnx?v=old"]);
  });

  it("still downloads when the browser blocks its cache", async () => {
    const blocked = { open: () => Promise.reject(new Error("blocked")) } as unknown as CacheStorage;
    const fetcher = vi.fn().mockResolvedValue(new Response(new Uint8Array([7])));
    const bytes = await downloadFile("/models/a.onnx", "/models/a.onnx?v=1", "the model", { cacheStorage: blocked, fetcher });
    expect([...bytes]).toEqual([7]);
  });
});

describe("loadingText", () => {
  it("explains the first download", () => {
    expect(loadingText(null)).toMatch(/about 25 MB/);
  });

  it("counts megabytes against the total", () => {
    expect(loadingText({ loaded: 12_300_000, total: 25_500_000 })).toBe("Downloading the detector: 12.3 of 25.5 MB. This browser keeps a copy for next time.");
  });

  it("counts megabytes when the total is unknown", () => {
    expect(loadingText({ loaded: 5_000_000, total: 0 })).toBe("Downloading the detector: 5.0 MB. This browser keeps a copy for next time.");
  });

  it("says when the files are in and the detector is starting", () => {
    expect(loadingText({ loaded: 25_500_000, total: 25_500_000 })).toBe("Starting the detector…");
  });
});
