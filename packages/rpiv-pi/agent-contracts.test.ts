import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const PACKAGE_ROOT = dirname(fileURLToPath(import.meta.url));

function read(path: string): string {
	return readFileSync(join(PACKAGE_ROOT, path), "utf-8");
}

describe("rpiv-pi discovery agent contracts", () => {
	it("codebase-locator is codebase-memory-first", () => {
		const text = read("agents/codebase-locator.md");
		expect(text).toContain(
			"tools: codebase_memory_get_architecture, codebase_memory_search_graph, codebase_memory_search_code, read",
		);
		expect(text).toContain("Use codebase-memory first");
		expect(text).not.toContain("tools: grep, find, ls");
	});

	it("codebase-analyzer is codebase-memory-first", () => {
		const text = read("agents/codebase-analyzer.md");
		expect(text).toContain(
			"tools: codebase_memory_search_graph, codebase_memory_search_code, codebase_memory_trace_path, codebase_memory_get_code_snippet, read",
		);
		expect(text).toContain("Use codebase-memory first");
		expect(text).not.toContain("tools: read, grep, find, ls");
	});

	it("codebase-pattern-finder is codebase-memory-first", () => {
		const text = read("agents/codebase-pattern-finder.md");
		expect(text).toContain(
			"tools: codebase_memory_search_graph, codebase_memory_search_code, codebase_memory_get_code_snippet, read",
		);
		expect(text).toContain("Use codebase-memory first");
		expect(text).not.toContain("tools: grep, find, read, ls");
	});

	it("integration-scanner is codebase-memory-first", () => {
		const text = read("agents/integration-scanner.md");
		expect(text).toContain(
			"tools: codebase_memory_search_graph, codebase_memory_search_code, codebase_memory_trace_path, codebase_memory_query_graph, read",
		);
		expect(text).toContain("Use codebase-memory first");
		expect(text).not.toContain("tools: grep, find, ls");
	});

	it("scope-tracer is codebase-memory-first", () => {
		const text = read("agents/scope-tracer.md");
		expect(text).toContain(
			"tools: codebase_memory_get_architecture, codebase_memory_search_graph, codebase_memory_search_code, codebase_memory_trace_path, codebase_memory_get_code_snippet, read",
		);
		expect(text).toContain("Use the codebase-memory discovery ladder");
		expect(text).not.toContain("tools: read, grep, find, ls");
	});
});

describe("rpiv-pi skill contracts", () => {
	it("core discovery/planning skills describe codebase-memory-first specialist behavior", () => {
		for (const path of [
			"skills/discover/SKILL.md",
			"skills/research/SKILL.md",
			"skills/design/SKILL.md",
			"skills/blueprint/SKILL.md",
			"skills/revise/SKILL.md",
		]) {
			const text = read(path);
			expect(text.toLowerCase()).toContain("codebase-memory");
		}
	});
});
