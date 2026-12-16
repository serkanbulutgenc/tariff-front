import type { components } from "./api/schema.gen";

export type Ancestor = components["schemas"]["Ancestor"];
export type Child = components["schemas"]["Child"];

export type Crumb =
	| { kind: "section"; no: number; name: string }
	| { kind: "node"; code: string; name: string };

/** Dotted display form of a Kod, chosen by its length. URLs keep the digits. */
export function formatCode(code: string): string {
	switch (code.length) {
		case 4:
			return `${code.slice(0, 2)}.${code.slice(2)}`;
		case 6:
			return `${code.slice(0, 4)}.${code.slice(4)}`;
		case 12:
			return [
				code.slice(0, 4),
				code.slice(4, 6),
				code.slice(6, 8),
				code.slice(8, 10),
				code.slice(10),
			].join(".");
		default:
			return code;
	}
}

export function isCode(param: string): boolean {
	return /^\d+$/.test(param);
}

/**
 * The Kod a URL names, which may be written with dots or spaces; null if it
 * names none.
 */
export function normalizeCode(param: string): string | null {
	const code = param.replace(/[.\s]/g, "");
	return isCode(code) ? code : null;
}

/** A node's name as running text: without the colon that introduces its rows. */
export function plainName(name: string): string {
	return name.replace(/\s*:\s*$/, "");
}

/** The Bölüm No in a URL, or null if it cannot name a section. */
export function parseSectionNo(param: string): number | null {
	return /^\d{1,2}$/.test(param) ? Number(param) : null;
}

/** The section and the coded ancestors; grouping rows are left out. */
export function breadcrumbOf(ancestors: Ancestor[]): Crumb[] {
	return ancestors.flatMap(({ kind, name, no, code }): Crumb[] => {
		if (kind === "section" && no !== null) return [{ kind, no, name }];
		if (kind === "node" && code !== null) return [{ kind, code, name }];
		return [];
	});
}

/**
 * "Tam tanım": the names of the coded and grouping ancestors, then the node's
 * own. The section is not part of it.
 */
export function fullDefinition(ancestors: Ancestor[], name: string): string {
	return [
		...ancestors.filter((a) => a.kind !== "section").map((a) => a.name),
		name,
	]
		.map(plainName)
		.join(" › ");
}
