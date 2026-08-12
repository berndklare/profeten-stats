import { readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { writeStatJson } from "./lib/io.ts";
import type { Transform } from "./lib/types.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const transformsDir = path.join(__dirname, "transforms");

interface TransformModule {
  default: Transform<unknown>;
}

async function main(): Promise<void> {
  const files = readdirSync(transformsDir).filter((f) => f.endsWith(".ts"));

  for (const file of files) {
    const modulePath = path.join(transformsDir, file);
    const moduleUrl = pathToFileURL(modulePath).href;
    const mod = (await import(moduleUrl)) as TransformModule;
    const { filename, data } = await mod.default();
    const written = writeStatJson(filename, data);
    console.log(
      `wrote ${path.relative(process.cwd(), written)} (from transforms/${file})`,
    );
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
