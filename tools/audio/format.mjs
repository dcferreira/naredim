// The one place the output format is set (ruling 7: if Lens Studio rejects mp3, change format.json).
import { readFileSync } from "node:fs";
export const FORMAT = JSON.parse(readFileSync(new URL("./format.json", import.meta.url), "utf8"));
