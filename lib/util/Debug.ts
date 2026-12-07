import { createRequire } from "node:module";

import type NormalDebug from "debug";

// loaded sync instead of with top level await, so require(esm) still works
let debug: typeof NormalDebug | undefined;
try {
    debug = createRequire(import.meta.url)("debug") as typeof NormalDebug;
} catch {
    // debug is optional
}

export function Debug(name: string, formatter: unknown, ...args: Array<unknown>): void {
    debug?.(`yiffy:${name}`)(formatter, ...args);
}
