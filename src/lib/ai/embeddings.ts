import "server-only";

import { join } from "node:path";

import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const modelId = "Xenova/bge-small-en-v1.5";
export const embeddingDimensions = 384;

type Globals = typeof globalThis & {
  __trueapplyEmbedder?: Promise<FeatureExtractionPipeline>;
};

export function isEmbedderLoaded() {
  return Boolean((globalThis as Globals).__trueapplyEmbedder);
}

function loadEmbedder() {
  const globals = globalThis as Globals;
  globals.__trueapplyEmbedder ??= (async () => {
    // Imported lazily: most requests never embed anything, and the library
    // plus its ONNX runtime take ~100 ms to load.
    const { env, pipeline } = await import("@huggingface/transformers");
    // Model files live in ./.models (git-ignored). `npm run build` warms it via
    // scripts/fetch-model.mjs and next.config.ts ships it with the server bundle,
    // so a cold start never downloads from the Hub. Override with TRANSFORMERS_CACHE_DIR.
    env.cacheDir = process.env.TRANSFORMERS_CACHE_DIR || join(process.cwd(), ".models");
    // The server disk is read-only in production, so never try to download.
    if (process.env.NODE_ENV === "production") env.allowRemoteModels = false;
    return pipeline("feature-extraction", modelId, { dtype: "q8" });
  })();
  return globals.__trueapplyEmbedder;
}

export async function embed(texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  const extractor = await loadEmbedder();
  const output = await extractor(texts, { pooling: "cls", normalize: true });
  return output.tolist() as number[][];
}

export async function embedOne(text: string) {
  const [vector] = await embed([text]);
  return vector;
}
