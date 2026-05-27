/**
 * Declarative registry of rpiv-pi's sibling Pi plugins.
 *
 * Single source of truth for: presence detection (package-checks.ts),
 * session_start "missing plugins" warning (session-hooks.ts), and
 * /rpiv-setup installer (setup-command.ts). Add a sibling here and every
 * consumer picks it up automatically.
 *
 * Detection is filesystem-based via a regex over the active Pi settings file
 * — no runtime import of sibling packages (keeps rpiv-core pure-orchestrator).
 */

export interface SiblingPlugin {
	/** Install spec passed to `pi install`. Prefixed with `npm:` for Pi's installer. */
	readonly pkg: string;
	/** Case-insensitive regex that matches the package in settings.json. */
	readonly matches: RegExp;
	/** What the sibling provides — shown in /rpiv-setup confirmation and reports. */
	readonly provides: string;
}

export const SIBLINGS: readonly SiblingPlugin[] = [
	{
		pkg: "npm:pi-subagents",
		matches: /(^|[^\w/-])pi-subagents(?![-\w])/i,
		provides: "subagent tool + /agents command",
	},
	{
		pkg: "npm:@juicesharp/rpiv-ask-user-question",
		matches: /rpiv-ask-user-question/i,
		provides: "ask_user_question tool",
	},
	{
		pkg: "npm:@juicesharp/rpiv-todo",
		matches: /rpiv-todo/i,
		provides: "todo tool + /todos command + overlay widget",
	},
	{
		pkg: "npm:@juicesharp/rpiv-advisor",
		matches: /rpiv-advisor/i,
		provides: "advisor tool + /advisor command",
	},
	{
		pkg: "npm:@juicesharp/rpiv-i18n",
		matches: /rpiv-i18n(?![-\w])/i,
		provides: "i18n SDK for Pi extensions — /languages command + --locale flag + registerStrings/scope/tr API",
	},
	{
		pkg: "npm:pi-web-access",
		matches: /pi-web-access(?![-\w])/i,
		provides: "web_search + fetch_content + get_search_content tools + /websearch",
	},
	{
		pkg: "npm:@juicesharp/rpiv-args",
		matches: /rpiv-args(?![-\w])/i,
		provides: "skill-argument resolver — substitutes $N/$ARGUMENTS in skill bodies",
	},
	{
		pkg: "npm:@juicesharp/rpiv-workflow",
		matches: /rpiv-workflow(?![-\w])/i,
		provides: "/wf command + workflow runner — chain skills into typed multi-stage pipelines",
	},
];

/**
 * Deprecated sibling packages that `/rpiv-setup` actively prunes from
 * the active Pi settings file (so upgraders don't end up with superseded
 * libraries loaded alongside their replacements). Single source of truth
 * for `prune-legacy-siblings.ts`.
 */
export interface LegacyPackage {
	/** Human-readable label used in the prune notify message. */
	readonly label: string;
	/** Case-insensitive regex matched against settings.json `packages[]` entries. */
	readonly matches: RegExp;
	/** Short reason — useful when debugging; not user-facing. */
	readonly reason: string;
}

export const LEGACY_SIBLINGS: readonly LegacyPackage[] = [
	{
		label: "@tintinweb/pi-subagents",
		matches: /@tintinweb\/pi-subagents(?![-\w])/i,
		reason: "superseded by pi-subagents (nicobailon fork)",
	},
	{
		label: "rpiv-web-tools",
		matches: /rpiv-web-tools(?![-\w])/i,
		reason: "superseded by pi-web-access to avoid duplicate web_search tool registration",
	},
];
