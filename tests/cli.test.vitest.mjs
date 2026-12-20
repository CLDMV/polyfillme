/**
 *
 *	@Project: @cldmv/polyfillme
 *	@Filename: tests/cli.test.vitest.mjs
 *	@Date: 2026-12-04T21:30:00-08:00 (1796448600)
 *	@Author: Nate Corcoran <CLDMV>
 *	@Email: <Shinrai@users.noreply.github.com>
 *	-----
 *	@Last modified by: Nate Corcoran <CLDMV> (Shinrai@users.noreply.github.com)
 *	@Last modified time: 2026-12-19T18:18:08-08:00 (1797733088)
 *	-----
 *	@Copyright: Copyright (c) 2013-2026 Catalyzed Motivation Inc. All rights reserved.
 *
 */

/**
 * Runs the CLI both ways: `node cli.js ...` and the `polyfillme` bin that npm links for a
 * dependent project (`node_modules/.bin/polyfillme` and `npx polyfillme`). Each suite works in its
 * own temp dir under the repo's gitignored `tmp/` so parallel test files never share state.
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cliPath = path.join(repoRoot, "cli.js");
const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
const isWindows = process.platform === "win32";

let workDir;
let projectDir;
let binPath;

/**
 * Run a command and capture status, stdout and stderr without throwing on a non-zero exit.
 * @param {string} command - Executable to run.
 * @param {string[]} args - Arguments.
 * @param {string} cwd - Working directory.
 * @returns {{ status: number|null, stdout: string, stderr: string }} Result.
 */
function run(command, args, cwd) {
	const result = spawnSync(command, args, { cwd, encoding: "utf8" });
	return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

beforeAll(() => {
	const tmpRoot = path.join(repoRoot, "tmp");
	fs.mkdirSync(tmpRoot, { recursive: true });
	workDir = fs.mkdtempSync(path.join(tmpRoot, "cli-test-"));
	fs.writeFileSync(path.join(workDir, "fixture.js"), "const flat = [1, [2]].flat();\nconst has = Object.hasOwn({}, 'a');\n");

	// A dependent project that installs this package from the working tree. npm links a directory
	// install and builds .bin from the package.json `bin` field, the same mapping a registry install gets.
	projectDir = path.join(workDir, "project");
	fs.mkdirSync(projectDir);
	fs.writeFileSync(path.join(projectDir, "package.json"), JSON.stringify({ name: "cli-consumer", version: "1.0.0", private: true }));
	fs.writeFileSync(path.join(projectDir, "fixture.js"), fs.readFileSync(path.join(workDir, "fixture.js")));
	execFileSync("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts", repoRoot], { cwd: projectDir, stdio: "pipe" });
	binPath = path.join(projectDir, "node_modules", ".bin", isWindows ? "polyfillme.cmd" : "polyfillme");
});

afterAll(() => {
	if (workDir) fs.rmSync(workDir, { recursive: true, force: true });
});

describe("package.json bin", () => {
	it("maps polyfillme to a file that exists, has a shebang and ships in the tarball", () => {
		expect(pkg.bin).toEqual({ polyfillme: "cli.js" });
		const source = fs.readFileSync(path.join(repoRoot, pkg.bin.polyfillme), "utf8");
		expect(source.startsWith("#!/usr/bin/env node\n")).toBe(true);
		if (!isWindows) expect(fs.statSync(cliPath).mode & 0o111).not.toBe(0);

		const packed = JSON.parse(
			execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], { cwd: repoRoot, encoding: "utf8" })
		);
		const names = packed[0].files.map((file) => file.path);
		expect(names).toContain("cli.js");
		expect(names).toContain("src/index.js");
		expect(names).toContain("src/lib/ast.js");
		expect(names.some((name) => name.startsWith("tests/"))).toBe(false);
	});

	it("declares yargs as a runtime dependency", () => {
		expect(pkg.dependencies.yargs).toBeTruthy();
		expect(pkg.devDependencies?.yargs).toBeUndefined();
	});
});

describe("node cli.js", () => {
	it("prints the polyfill output for a scanned file and exits 0", () => {
		const result = run(process.execPath, [cliPath, "--ecmaVersion", "es2018", "--files", "fixture.js"], workDir);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain("// polyfill-library for builtins.Array.flat");
		expect(result.stdout).toContain("Features requested: Array.flat");
		expect(result.stderr).toBe("");
	});

	it("writes the output to --filePath instead of stdout", () => {
		const out = path.join(workDir, "out.js");
		const result = run(process.execPath, [cliPath, "--ecmaVersion", "es2018", "--files", "fixture.js", "--filePath", out], workDir);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain(`Polyfill output written to ${out}`);
		expect(fs.readFileSync(out, "utf8")).toContain("// polyfill-library for builtins.Array.flat");
	});

	it("prints the help text and exits 0 with --help", () => {
		const result = run(process.execPath, [cliPath, "--help"], workDir);
		expect(result.status).toBe(0);
		for (const option of ["--ecmaVersion", "--files", "--includedPolyfills", "--additionalPolyfills", "--source", "--filePath", "--help"]) {
			expect(result.stdout).toContain(option);
		}
		expect(result.stdout).toContain("Target ES/ECMA version");
		expect(result.stdout).toContain("File globs to scan");
	});

	it("exits 1 and names the missing arguments when required options are absent", () => {
		const result = run(process.execPath, [cliPath], workDir);
		expect(result.status).toBe(1);
		expect(result.stderr).toContain("Missing required arguments: ecmaVersion, files");
	});

	it("exits 1 with an Error line when polyfillme rejects the options", () => {
		const result = run(process.execPath, [cliPath, "--ecmaVersion=", "--files", "fixture.js"], workDir);
		expect(result.status).toBe(1);
		expect(result.stderr).toContain("Error: ecmaVersion (string) is required.");
	});
});

describe("polyfillme bin", () => {
	it("runs through node_modules/.bin/polyfillme", () => {
		const result = run(binPath, ["--ecmaVersion", "es2018", "--files", "fixture.js"], projectDir);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain("Features requested: Array.flat");
	});

	it("runs through npx polyfillme", () => {
		const result = run("npx", ["--no-install", "polyfillme", "--ecmaVersion", "es2018", "--files", "fixture.js"], projectDir);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain("Features requested: Array.flat");
	});

	it("prints the same help text through the bin", () => {
		const result = run("npx", ["--no-install", "polyfillme", "--help"], projectDir);
		expect(result.status).toBe(0);
		expect(result.stdout).toContain("--ecmaVersion");
	});

	it("exits 1 through the bin when required options are absent", () => {
		const result = run("npx", ["--no-install", "polyfillme"], projectDir);
		expect(result.status).toBe(1);
		expect(result.stderr).toContain("Missing required arguments: ecmaVersion, files");
	});
});
