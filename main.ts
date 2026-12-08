// One sentence that makes a stranger smile entry.
// Writes one sentence (1-280 chars, UTF-8) to /output/entry.txt.
// Stdlib only: no network, no environment reads, no external files.
import { mkdirSync, writeFileSync } from "node:fs";

const TEXT =
  "Between your smile and the seat you just offered a stranger, my bad morning quietly gave up and went home.";

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", TEXT, "utf8");
