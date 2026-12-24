// The schedule writes Bölüm titles in capitals, and Fasıl titles with every
// word capitalised ("Etler Ve Yenilen Sakatat"). Both are rewritten as Turkish
// titles where they are read.

/** Words a Turkish title leaves small, unless they open it. */
const SMALL_WORDS = new Set(["ve", "veya", "ile", "için", "da", "de", "ki"]);

const PATH_SEPARATOR = " › ";

/** A small word capitalised in the middle of a title. */
const RAISED_SMALL_WORD = /(?<=\s)(Ve|Veya|İle|İçin)(?=\s)/g;

/** Turkish-aware, so İ and I keep their dots. */
export function titleCase(name: string): string {
	if (/\p{Ll}/u.test(name)) {
		return name.replace(RAISED_SMALL_WORD, (word) =>
			word.toLocaleLowerCase("tr"),
		);
	}
	const lower = name.toLocaleLowerCase("tr");
	return lower.replace(/\p{L}[\p{L}\p{M}'’]*/gu, (word, at: number) => {
		const opens = !/\p{L}/u.test(lower.slice(0, at));
		if (!opens && SMALL_WORDS.has(word)) return word;
		return word.charAt(0).toLocaleUpperCase("tr") + word.slice(1);
	});
}

/** The name of a Kod: only a Fasıl's (two digits) is a title. */
export function codeName(code: string | null, name: string): string {
	return code?.length === 2 ? titleCase(name) : name;
}

type Named = {
	kind: string;
	code?: string | null;
	name: string;
};

/** An ancestor or a child row, as it is to be read. */
export function withTitle<T extends Named>(row: T): T {
	return row.kind === "section"
		? { ...row, name: titleCase(row.name) }
		: { ...row, name: codeName(row.code ?? null, row.name) };
}

/** A search result's path: the Bölüm first, then the Fasıl. */
export function pathTitles(path: string): string {
	return path
		.split(PATH_SEPARATOR)
		.map((name, depth) => (depth < 2 ? titleCase(name) : name))
		.join(PATH_SEPARATOR);
}
