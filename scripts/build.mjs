/**
 *
 *	@Project: @cldmv/polyfillme
 *	@Filename: scripts/build.mjs
 *	@Date: 2026-12-04T21:12:25-08:00 (1796447545)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-12-04T21:13:57-08:00 (1796447637)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * @fileoverview Builds dist/ from src/: one minified file per source module, in the same layout.
 *
 * esbuild minifies each `src/**\/*.mjs` file on its own (`bundle: false`), keeping names for stack traces
 * and writing source maps back to src/. Nothing is bundled, so every module exists once and the CLI
 * (dist/bin/polyfillme.mjs) imports the library (dist/index.mjs) by plain relative import. The hand-written
 * CommonJS entry (src/index.cjs) and the one runtime data file (the ES feature map the library reads at
 * load time) are copied as they are. The MDN generator inputs stay out of dist/.
 */
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = path.join(root, "src");
const dist = path.join(root, "dist");

rmSync(dist, { recursive: true, force: true });

const entryPoints = readdirSync(src, { recursive: true })
	.map(String)
	.filter((file) => file.endsWith(".mjs"))
	.map((file) => path.join(src, file));

await build({
	entryPoints,
	outdir: dist,
	outbase: src,
	outExtension: { ".js": ".mjs" },
	bundle: false,
	format: "esm",
	platform: "node",
	target: "node20",
	minify: true,
	keepNames: true,
	sourcemap: true,
	logLevel: "warning"
});

// Runtime files that are not .mjs sources, copied to the same relative path.
for (const file of ["index.cjs", "data/mdn/mdn.es.json"]) {
	mkdirSync(path.dirname(path.join(dist, file)), { recursive: true });
	copyFileSync(path.join(src, file), path.join(dist, file));
}
