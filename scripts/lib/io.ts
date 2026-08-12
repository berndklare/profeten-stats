import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, "../..");
export const RAW_DIR = path.join(ROOT_DIR, "src/data/raw");
export const STATS_DIR = path.join(ROOT_DIR, "src/data/stats");

/** Reads and parses a JSON file located under src/data/raw. Never writes here. */
export function readRawJson<T>(relativePath: string): T {
  const fullPath = path.join(RAW_DIR, relativePath);
  return JSON.parse(readFileSync(fullPath, "utf-8")) as T;
}

/** Writes a derived stat file under src/data/stats with a consistent format. */
export function writeStatJson<T>(filename: string, data: T): string {
  mkdirSync(STATS_DIR, { recursive: true });
  const fullPath = path.join(STATS_DIR, filename);
  writeFileSync(fullPath, `${JSON.stringify(data, null, 2)}\n`, "utf-8");
  return fullPath;
}
