import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { findLegacySiblings, pruneLegacySiblings } from "./prune-legacy-siblings.js";
import { getPiAgentSettingsPath } from "./utils.js";

function writeSettingsRaw(raw: string): void {
	const settingsPath = getPiAgentSettingsPath();
	mkdirSync(dirname(settingsPath), { recursive: true });
	writeFileSync(settingsPath, raw, "utf-8");
}

function writeSettings(contents: unknown): void {
	writeSettingsRaw(JSON.stringify(contents));
}

function readSettingsRaw(): string {
	return readFileSync(getPiAgentSettingsPath(), "utf-8");
}

function readSettings(): unknown {
	return JSON.parse(readSettingsRaw());
}

describe("pruneLegacySiblings", () => {
	it("no settings file → pruned: []", () => {
		expect(pruneLegacySiblings()).toEqual({ pruned: [] });
	});

	it("invalid JSON → pruned: [], file byte-exact unchanged", () => {
		writeSettingsRaw("{not json");
		expect(pruneLegacySiblings()).toEqual({ pruned: [] });
		expect(readSettingsRaw()).toBe("{not json");
	});

	it("non-object top-level (array) → pruned: [], file unchanged", () => {
		writeSettings([1, 2, 3]);
		expect(pruneLegacySiblings()).toEqual({ pruned: [] });
		expect(readSettings()).toEqual([1, 2, 3]);
	});

	it("no packages field → pruned: []", () => {
		writeSettings({ other: "data" });
		expect(pruneLegacySiblings()).toEqual({ pruned: [] });
		expect(readSettings()).toEqual({ other: "data" });
	});

	it("non-array packages field → pruned: []", () => {
		writeSettings({ packages: "not-array" });
		expect(pruneLegacySiblings()).toEqual({ pruned: [] });
	});

	it("only non-legacy entries → pruned: [], file unchanged", () => {
		writeSettings({
			packages: [
				"npm:pi-perplexity",
				"npm:@juicesharp/rpiv-todo",
				"npm:pi-subagents",
				"npm:@juicesharp/rpiv-web-tools",
			],
		});
		const before = readSettingsRaw();
		expect(pruneLegacySiblings()).toEqual({ pruned: [] });
		expect(readSettingsRaw()).toBe(before);
	});

	it("legacy-only: removes @tintinweb/pi-subagents, preserves other top-level keys", () => {
		writeSettings({
			defaultProvider: "zai",
			theme: "dark",
			packages: ["npm:@tintinweb/pi-subagents"],
		});
		const result = pruneLegacySiblings();
		expect(result.pruned).toEqual(["npm:@tintinweb/pi-subagents"]);
		expect(readSettings()).toEqual({
			defaultProvider: "zai",
			theme: "dark",
			packages: [],
		});
	});

	it("mixed list: prunes @tintinweb/pi-subagents only, preserves pi-subagents and other entries", () => {
		writeSettings({
			packages: [
				"npm:pi-perplexity",
				"npm:pi-subagents",
				"npm:@juicesharp/rpiv-todo",
				"/repo/packages/rpiv-pi",
				null,
				42,
				"npm:@tintinweb/pi-subagents",
			],
		});
		const result = pruneLegacySiblings();
		expect(result.pruned).toEqual(["npm:@tintinweb/pi-subagents"]);
		expect(readSettings()).toEqual({
			packages: [
				"npm:pi-perplexity",
				"npm:pi-subagents",
				"npm:@juicesharp/rpiv-todo",
				"/repo/packages/rpiv-pi",
				null,
				42,
			],
		});
	});

	it("mixed list: prunes pi-web-access only, preserves rpiv-web-tools and other entries", () => {
		writeSettings({
			packages: [
				"npm:pi-perplexity",
				"npm:@juicesharp/rpiv-web-tools",
				"npm:@juicesharp/rpiv-todo",
				"/repo/packages/pi-web-access",
				null,
				42,
				"npm:pi-web-access",
			],
		});
		const result = pruneLegacySiblings();
		expect(result.pruned).toEqual(["/repo/packages/pi-web-access", "npm:pi-web-access"]);
		expect(readSettings()).toEqual({
			packages: ["npm:pi-perplexity", "npm:@juicesharp/rpiv-web-tools", "npm:@juicesharp/rpiv-todo", null, 42],
		});
	});

	it("prunes settings from PI_CODING_AGENT_DIR when configured", () => {
		process.env.PI_CODING_AGENT_DIR = join(process.env.HOME!, ".config", "pi", "agent");
		writeSettings({
			packages: ["npm:@tintinweb/pi-subagents"],
		});
		expect(pruneLegacySiblings().pruned).toEqual(["npm:@tintinweb/pi-subagents"]);
		expect(readSettings()).toEqual({ packages: [] });
	});

	it("idempotent: second call after prune is a no-op", () => {
		writeSettings({
			packages: ["npm:@tintinweb/pi-subagents"],
		});
		expect(pruneLegacySiblings().pruned).toEqual(["npm:@tintinweb/pi-subagents"]);
		expect(pruneLegacySiblings()).toEqual({ pruned: [] });
	});

	it("case-insensitive match", () => {
		writeSettings({
			packages: ["NPM:@TINTINWEB/PI-SUBAGENTS"],
		});
		expect(pruneLegacySiblings().pruned).toEqual(["NPM:@TINTINWEB/PI-SUBAGENTS"]);
	});
});

describe("findLegacySiblings (read-only scan)", () => {
	it("no settings file → []", () => {
		expect(findLegacySiblings()).toEqual([]);
	});

	it("invalid JSON → []", () => {
		writeSettingsRaw("{not json");
		expect(findLegacySiblings()).toEqual([]);
	});

	it("non-object top-level → []", () => {
		writeSettings([1, 2, 3]);
		expect(findLegacySiblings()).toEqual([]);
	});

	it("no packages field → []", () => {
		writeSettings({ other: "data" });
		expect(findLegacySiblings()).toEqual([]);
	});

	it("non-array packages field → []", () => {
		writeSettings({ packages: "not-array" });
		expect(findLegacySiblings()).toEqual([]);
	});

	it("only non-legacy entries → []", () => {
		writeSettings({
			packages: [
				"npm:pi-perplexity",
				"npm:@juicesharp/rpiv-todo",
				"npm:pi-subagents",
				"npm:@juicesharp/rpiv-web-tools",
			],
		});
		expect(findLegacySiblings()).toEqual([]);
	});

	it("returns legacy entries without mutating settings.json", () => {
		writeSettings({
			defaultProvider: "zai",
			packages: ["npm:@tintinweb/pi-subagents", "npm:@juicesharp/rpiv-todo"],
		});
		const before = readSettingsRaw();
		expect(findLegacySiblings()).toEqual(["npm:@tintinweb/pi-subagents"]);
		expect(readSettingsRaw()).toBe(before);
	});

	it("finds pi-web-access legacy entries without mutating settings.json", () => {
		writeSettings({
			packages: ["npm:pi-web-access", "npm:@juicesharp/rpiv-web-tools", "/repo/packages/pi-web-access"],
		});
		const before = readSettingsRaw();
		expect(findLegacySiblings()).toEqual(["npm:pi-web-access", "/repo/packages/pi-web-access"]);
		expect(readSettingsRaw()).toBe(before);
	});

	it("reads settings from PI_CODING_AGENT_DIR when configured", () => {
		process.env.PI_CODING_AGENT_DIR = join(process.env.HOME!, ".config", "pi", "agent");
		writeSettings({ packages: ["npm:@tintinweb/pi-subagents"] });
		expect(findLegacySiblings()).toEqual(["npm:@tintinweb/pi-subagents"]);
	});

	it("idempotent: repeat call returns the same list and does not mutate", () => {
		writeSettings({ packages: ["npm:@tintinweb/pi-subagents"] });
		const before = readSettingsRaw();
		expect(findLegacySiblings()).toEqual(["npm:@tintinweb/pi-subagents"]);
		expect(findLegacySiblings()).toEqual(["npm:@tintinweb/pi-subagents"]);
		expect(readSettingsRaw()).toBe(before);
	});
});
