#!/usr/bin/env node
/**
 *
 *	@Project: @cldmv/polyfillme
 *	@Filename: cli.js
 *	@Date: 2025-07-19T20:03:08-07:00 (1752980588)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-12-04T22:00:00-08:00 (1796450400)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * @fileoverview `node cli.js` entry. The CLI itself is src/bin/polyfillme.mjs (dist/bin/polyfillme.mjs once
 * built); this file only hands over to it, so there is one copy of the code. A checkout that has not been built
 * runs the source instead.
 */
import { existsSync } from "node:fs";

const built = new URL("./dist/bin/polyfillme.mjs", import.meta.url);
await import(existsSync(built) ? built.href : new URL("./src/bin/polyfillme.mjs", import.meta.url).href);
