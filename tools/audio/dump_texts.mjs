// Prints CLIP_TEXT from Assets/Scripts/core/orders.ts as JSON: {lang: {clipId: text}}.
// Node 24 strips the types on import; orders.ts must stay erasable-only TS with no imports.
import { pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = resolve(here, "../../Assets/Scripts/core/orders.ts");
const mod = await import(pathToFileURL(file).href);
process.stdout.write(JSON.stringify(mod.CLIP_TEXT));
