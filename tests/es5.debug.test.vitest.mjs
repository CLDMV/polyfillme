/**
 *
 *	@Project: @cldmv/polyfillme
 *	@Filename: tests/es5.debug.test.vitest.mjs
 *	@Date: 2026-08-02T23:53:31-07:00 (1785740011)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-12-04T21:13:58-08:00 (1796447638)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

import polyfillme from "../src/index.mjs";

(async () => {
	const result = await polyfillme({
		ecmaVersion: "es5",
		files: ["tests/testfile.js"],
		includedPolyfills: [],
		additionalPolyfills: [],
		writeToFile: false
	});
	console.log("polyfillme ES5 result:", result);
})();
