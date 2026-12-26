/** Which branches of the Tarife Ağacı are open, as `/tarife?acik=` keeps it. */

/** A row as far as closing a branch needs it. */
type Coded = { code: string | null; children: Coded[] };

export type TreeSearch = { acik?: string };

// A comma would be percent-encoded in the address.
const SEPARATOR = "_";
// The server render loads every open branch: a URL must not ask for thousands.
const MAX_OPEN = 100;
// A Bölüm No, marked so that Bölüm 10 is not Fasıl 10; or the Kod of a Fasıl,
// Pozisyon, Alt Pozisyon or GTİP.
const KEY = /^(b[1-9]\d?|\d{2}|\d{4}|\d{6}|\d{12})$/;

export function sectionKey(no: number): string {
	return `b${no}`;
}

/** The Bölüm No of a key, or null if the key is a Kod. */
export function sectionNoOf(key: string): number | null {
	return key.startsWith("b") ? Number(key.slice(1)) : null;
}

export function parseOpenKeys(acik: unknown): string[] {
	const keys = String(acik ?? "")
		.split(SEPARATOR)
		.filter((key) => KEY.test(key));
	return [...new Set(keys)].slice(0, MAX_OPEN);
}

function written(keys: string[]): string | undefined {
	return keys.join(SEPARATOR) || undefined;
}

export function parseTreeSearch(search: Record<string, unknown>): TreeSearch {
	return { acik: written(parseOpenKeys(search.acik)) };
}

export function openBranch(acik: string | undefined, key: string) {
	return written(parseOpenKeys([acik, key].filter(Boolean).join(SEPARATOR)));
}

function codesIn(rows: Coded[]): string[] {
	return rows.flatMap((row) =>
		row.code === null ? codesIn(row.children) : [row.code],
	);
}

/**
 * Closes a branch and everything under it. A Kod starts with its parent's Kod;
 * a Bölüm has none, so its rows say which Fasıl are its own.
 */
export function closeBranch(
	acik: string | undefined,
	key: string,
	rows: Coded[],
): string | undefined {
	const roots = sectionNoOf(key) === null ? [key] : codesIn(rows);
	return written(
		parseOpenKeys(acik).filter(
			(open) => open !== key && !roots.some((root) => open.startsWith(root)),
		),
	);
}
