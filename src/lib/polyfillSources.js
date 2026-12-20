/**
 *
 *	@Project: @cldmv/polyfillme
 *	@Filename: src/lib/polyfillSources.js
 *	@Date: 2025-07-19T20:03:08-07:00 (1752980588)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-12-19T18:18:08-08:00 (1797733088)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

const polyfillLibrary = require("polyfill-library");
// Uses the global `fetch` (Node 18+; the package targets Node 22+ via CI). The
// former `require("node-fetch")` was a dead dependency — not declared in
// package.json and absent from the lockfile — so requiring this module threw
// MODULE_NOT_FOUND before any test could run.
const fetch = globalThis.fetch;

/**
 * Fetches polyfill code for a list of features from the specified source.
 * @param {string[]} features - List of features to polyfill.
 * @param {string} source - Polyfill source ('cloudflare' or 'polyfill-library').
 * @returns {Promise<string>} - Concatenated polyfill code.
 */
async function fetchPolyfillCode(features, source = "polyfill-library") {
	let polyfillContent = "";
	if (source === "cloudflare") {
		for (const feature of features) {
			const url = `https://cdnjs.cloudflare.com/polyfill/feature/${encodeURIComponent(feature)}`;
			const res = await fetch(url);
			polyfillContent += `// Cloudflare polyfill for ${feature}\n` + (await res.text()) + "\n";
		}
	} else {
		// Default to polyfill-library
		const isProd = process.env.NODE_ENV === "production";
		for (let feature of features) {
			// Build candidate names for polyfill-library
			const candidates = [feature];
			if (feature.startsWith("builtins.")) {
				candidates.push(feature.replace("builtins.", ""));
			}
			if (feature.startsWith("Array.")) {
				candidates.push(feature.replace("Array.", "Array.prototype."));
			}
			if (feature.startsWith("Object.")) {
				candidates.push(feature.replace("Object.", "Object.prototype."));
			}
			if (feature === "Promise" || feature === "builtins.Promise") {
				candidates.push("Promise");
			}
			// Try each candidate until one returns a non-empty polyfill
			let code = "";
			let usedName = feature;
			for (const candidate of candidates) {
				code = await polyfillLibrary.getPolyfillString({
					features: { [candidate]: {} },
					minify: isProd,
					production: isProd
				});
				if (code && !code.includes("These features were not recognised")) {
					usedName = candidate;
					break;
				}
			}
			polyfillContent += `// polyfill-library for ${usedName}\n` + code + "\n";
		}
	}
	return polyfillContent;
}

module.exports = {
	fetchPolyfillCode
};
