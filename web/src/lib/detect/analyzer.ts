// Browser-only: runs the same two ONNX models as the Android app, on the user's own computer.
// The video never leaves the browser; only alerts and their photos are saved (lib/detect/save.ts).
import type { InferenceSession, Tensor } from "onnxruntime-web";
import { clearDetectorCache, downloadFile, type OnBytes } from "./download";
import type { Photo } from "./tracking";
import { letterboxMapping, parseOutput, toSource, type Box, type Detection } from "./yolo";

type Ort = typeof import("onnxruntime-web/wasm");

export type Stage = { session: InferenceSession; size: number; classes: string[] };
export type Models = { ort: Ort; version: string; stage1: Stage; stage2: Stage };

type ManifestEntry = { file: string; input: number; classes: string[] };

let cached: Promise<Models> | null = null;

/**
 * Threads need the page to be cross-origin isolated, which next.config.ts turns on for
 * /detect only. Reached by an in-app link instead of a full page load, it isn't, so one thread.
 */
export function threadCount(): number {
  if (typeof self === "undefined" || !self.crossOriginIsolated) return 1;
  return Math.min(4, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)));
}

/** Bytes of the detector's files received so far, and their total (0 until every size is known). */
export type LoadProgress = { loaded: number; total: number };

const RUNTIME = "ort-wasm-simd-threaded.wasm";

export function loadModels(onProgress?: (progress: LoadProgress) => void): Promise<Models> {
  cached ??= (async () => {
    const ort = await import("onnxruntime-web/wasm");
    const manifestBytes = await downloadFile("/models/models.json", "", "the list of detection models", { cacheStorage: null });
    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes)) as { version: string; stage1: ManifestEntry; stage2: ManifestEntry };

    // The runtime and the models are downloaded here, with retries and a saved copy, rather than by
    // ONNX Runtime itself, whose one try ends in "both async and sync fetching of the wasm failed".
    const track = progressOf(3, onProgress);
    const model = (entry: ManifestEntry, label: string, index: number) =>
      downloadFile(`/models/${entry.file}`, `/models/${entry.file}?v=${encodeURIComponent(manifest.version)}`, label, { onProgress: track(index) });
    const [runtime, model1, model2] = await Promise.all([
      downloadFile(`/ort/${RUNTIME}`, `/ort/${RUNTIME}?v=${ort.env.versions.web ?? "1"}`, "the detector’s AI runtime", { onProgress: track(0) }),
      model(manifest.stage1, "the motorcycle model", 1),
      model(manifest.stage2, "the head model", 2),
    ]);

    // Handed over directly, the runtime file is not fetched again; /ort/ still serves its small loader.
    ort.env.wasm.wasmPaths = "/ort/";
    ort.env.wasm.wasmBinary = runtime;
    ort.env.wasm.numThreads = threadCount();
    try {
      const open = async (bytes: Uint8Array, entry: ManifestEntry): Promise<Stage> => ({
        session: await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"], graphOptimizationLevel: "all" }),
        size: entry.input,
        classes: entry.classes,
      });
      const [stage1, stage2] = await Promise.all([open(model1, manifest.stage1), open(model2, manifest.stage2)]);
      return { ort, version: manifest.version, stage1, stage2 };
    } catch (error) {
      // A damaged saved copy must not break the page for good: the next try downloads fresh files.
      await clearDetectorCache();
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`The detector couldn’t start in this browser (${reason}). Reload the page and try again.`);
    }
  })().catch((error) => {
    cached = null;
    throw error;
  });
  return cached;
}

const megabytes = (bytes: number) => (bytes / 1e6).toFixed(1);

/** What the page says while the detector's files download and start. */
export function loadingText(download: LoadProgress | null): string {
  if (!download || download.loaded === 0) {
    return "Loading the detector. The first time it downloads about 25 MB, then this browser keeps a copy.";
  }
  if (download.total > 0 && download.loaded >= download.total) return "Starting the detector…";
  const of = download.total > 0 ? ` of ${megabytes(download.total)}` : "";
  return `Downloading the detector: ${megabytes(download.loaded)}${of} MB. This browser keeps a copy for next time.`;
}

/** Adds up the progress of several downloads into one figure for the page. */
function progressOf(files: number, report?: (progress: LoadProgress) => void): (index: number) => OnBytes {
  const loaded: number[] = Array(files).fill(0);
  const totals: number[] = Array(files).fill(0);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  return (index) => (bytes, size) => {
    loaded[index] = bytes;
    totals[index] = size;
    report?.({ loaded: sum(loaded), total: totals.every((t) => t > 0) ? sum(totals) : 0 });
  };
}

export type Scratch = { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D };

export function scratch(size: number): Scratch {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser cannot draw video frames.");
  return { canvas, ctx };
}

function toTensor(ort: Ort, { ctx }: Scratch, size: number): Tensor {
  const { data } = ctx.getImageData(0, 0, size, size);
  const plane = size * size;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i++) {
    input[i] = data[i * 4] / 255;
    input[plane + i] = data[i * 4 + 1] / 255;
    input[2 * plane + i] = data[i * 4 + 2] / 255;
  }
  return new ort.Tensor("float32", input, [1, 3, size, size]);
}

/** Runs one stage on a region of the frame and returns boxes in frame pixels. */
export async function detect(models: Models, stage: Stage, pad: Scratch, frame: HTMLCanvasElement, region: Box, minScore: number): Promise<Detection[]> {
  const mapping = letterboxMapping(region, stage.size);
  pad.ctx.fillStyle = "#000";
  pad.ctx.fillRect(0, 0, stage.size, stage.size);
  pad.ctx.drawImage(
    frame,
    region.x1,
    region.y1,
    region.x2 - region.x1,
    region.y2 - region.y1,
    mapping.padX,
    mapping.padY,
    (region.x2 - region.x1) * mapping.scale,
    (region.y2 - region.y1) * mapping.scale,
  );
  const input = toTensor(models.ort, pad, stage.size);
  const outputs = await stage.session.run({ [stage.session.inputNames[0]]: input });
  const output = outputs[stage.session.outputNames[0]];
  const found = parseOutput(output.data as Float32Array, output.dims, minScore);
  input.dispose();
  output.dispose();
  return found.map((d) => ({ ...d, box: toSource(d.box, mapping) }));
}

/** A JPEG of one area of the frame, at most `maxSide` pixels on its long side. */
export function photo(frame: HTMLCanvasElement, region: Box, maxSide = 360, quality = 0.85): Photo {
  const w = Math.max(1, region.x2 - region.x1);
  const h = Math.max(1, region.y2 - region.y1);
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  canvas.getContext("2d")?.drawImage(frame, region.x1, region.y1, w, h, 0, 0, canvas.width, canvas.height);
  return { dataUrl: canvas.toDataURL("image/jpeg", quality), width: canvas.width, height: canvas.height };
}

/** A small JPEG of one area of the frame, for the results list. */
export function crop(frame: HTMLCanvasElement, region: Box, maxSide = 360): string {
  return photo(frame, region, maxSide).dataUrl;
}

/** One area of the frame fitted into a fixed size with dark bars, like the app's list thumbnails. */
export function thumbnail(frame: HTMLCanvasElement, region: Box, width = 320, height = 240, quality = 0.7): Photo {
  const w = Math.max(1, region.x2 - region.x1);
  const h = Math.max(1, region.y2 - region.y1);
  const scale = Math.min(width / w, height / h);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(frame, region.x1, region.y1, w, h, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
  }
  return { dataUrl: canvas.toDataURL("image/jpeg", quality), width, height };
}
