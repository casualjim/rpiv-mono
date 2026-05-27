/**
 * Detect + remove deprecated sibling package entries from
 * the active Pi agent settings file.
 *
 * Split into two phases so /rpiv-setup can preview pending changes in the
 * confirmation dialog and apply the mutation only after the user agrees:
 *
 *   findLegacySiblings()  — read-only scan; returns the entries that WOULD
 *                           be pruned. Safe to call before confirmation.
 *   pruneLegacySiblings() — mutating apply step; rewrites settings.json.
 *                           Call only after the user has confirmed.
 *
 * Both helpers are fail-soft (missing file / invalid JSON / non-object /
 * unwritable → empty result), idempotent, and have no plugin API
 * dependency.
 *
 * Background: users migrating back to nicobailon's pi-subagents may have
 * stale @tintinweb/pi-subagents entries in settings.json. The prune removes
 * the superseded package after the user explicitly confirms the /rpiv-setup
 * mutation.
 */

import { writeFileSync } from "node:fs";
import { LEGACY_SIBLINGS } from "./siblings.js";
import { getPiAgentSettingsPath, readPiAgentSettings } from "./utils.js";

export interface PruneLegacySiblingsResult {
	/** settings.json `packages[]` entries that were removed (empty = no-op). */
	pruned: string[];
}

function partitionPackages(packages: unknown[]): { legacy: string[]; kept: unknown[] } {
	const legacy: string[] = [];
	const kept = packages.filter((entry) => {
		if (typeof entry !== "string") return true;
		const isLegacy = LEGACY_SIBLINGS.some((l) => l.matches.test(entry));
		if (isLegacy) legacy.push(entry);
		return !isLegacy;
	});
	return { legacy, kept };
}

/**
 * Read-only scan: returns the legacy entries that pruneLegacySiblings()
 * would remove. Does not touch the filesystem beyond reading settings.json.
 * Safe to call before any user confirmation.
 */
export function findLegacySiblings(): string[] {
	const parsed = readPiAgentSettings();
	if (!parsed) return [];
	return partitionPackages(parsed.packages).legacy;
}

/**
 * Mutating apply step: rewrites settings.json with legacy entries removed.
 * Returns a structured report so callers can emit a conditional notify.
 * Never throws. Call AFTER the user has confirmed the cleanup.
 */
export function pruneLegacySiblings(): PruneLegacySiblingsResult {
	const parsed = readPiAgentSettings();
	if (!parsed) return { pruned: [] };
	const { legacy, kept } = partitionPackages(parsed.packages);
	if (legacy.length === 0) return { pruned: [] };

	parsed.settings.packages = kept;
	try {
		writeFileSync(getPiAgentSettingsPath(), `${JSON.stringify(parsed.settings, null, 2)}\n`, "utf-8");
	} catch {
		return { pruned: [] };
	}
	return { pruned: legacy };
}
