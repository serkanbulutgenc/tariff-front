/**
 * Atıflar: mentions of a Bölüm or a coded node in an Açıklama or a Yazı
 * (tariff-infra#195). The text is not changed; the links are made as it is
 * drawn.
 *
 * The back end finds mentions with the same rules (`apps/tariff/atiflar.py`,
 * for its report). `fixtures/atif_cases.json` holds the cases both must agree
 * on; change one side with the other. Where a mention leads, the back end says.
 */
import type { Nodes, Root, RootContent, Text } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { remarkBlocks, remarkContainers } from "./markdown-directives";

export type MentionKind = "code" | "chapter" | "section";

export type Mention = {
	kind: MentionKind;
	/** Digits: the Kod, or the Bölüm No. */
	value: string;
	start: number;
	end: number;
};

const LETTER = "\\p{L}";
const WORD = "[\\p{L}\\p{N}]";
// White space within a paragraph: at most one line break.
const SPACE = "(?:[^\\S\\n]+(?:\\n[^\\S\\n]*)?|\\n[^\\S\\n]*)";
const GAP = `(?:${SPACE})?`;
const SUFFIX = `(?:inci|ıncı|üncü|uncu|nci|ncı|ncü|ncu)(?!${LETTER})`;
// The `\.` of a source that only keeps a line from starting a list.
const ORDINAL = `(?:${GAP}\\\\?\\.|${GAP}['’]?${GAP}${SUFFIX})`;
const SEPARATOR =
	`(?:${GAP},${GAP}(?:(?:veya|ve)${SPACE})?` +
	`|${SPACE}(?:veya|ve|ila|ilâ|ile)${SPACE}` +
	`|${GAP}-${GAP})`;
const ENDING = `${LETTER}*(?:['’]${LETTER}+)?`;

// `33.04`, `0201.10`, `0204.22.30.00`.
const DOTTED =
	/(?<![\d.%\\])(?:\d{4}\.\d{2}(?:\.\d{2}){0,3}|\d{2}\.\d{2})(?!\d|\.\d)/g;

// A number after "Fasıl" that is not the number of a note or an ordinal.
const CHAPTER_NUMBER =
	`\\d{1,2}(?!\\d|[.,]\\d|${LETTER}` +
	`|${GAP}(?:no|nolu|numaralı)(?!${LETTER})` +
	`|\\.${GAP}(?:no|nolu|not)(?!${LETTER})` +
	`|${GAP}['’]?${GAP}${SUFFIX}` +
	`|${GAP}\\(${GAP}${LETTER}${GAP}\\))`;
// "Fasıl 39", "Fasıl 39, 40 veya 63".
const chapterAfter =
	`(?<!${WORD})(?<head>(?:[Ff]asıl(?:lar)?|FASIL(?:LAR)?)${SPACE})` +
	`(?<list>${CHAPTER_NUMBER}(?:${SEPARATOR}${CHAPTER_NUMBER})*)`;
const CHAPTER_AFTER = new RegExp(chapterAfter, "dgu");
const CHAPTER_AFTER_HERE = new RegExp(chapterAfter, "uy");
// "16 ncı fasılda", "2 nci veya 3 üncü Fasıllarda", "4 üncü Faslın".
const CHAPTER_BEFORE = new RegExp(
	`(?<![\\d.,%\\\\])(?<!${LETTER})` +
		`(?<list>(?:\\d{1,2}(?:${ORDINAL})?${SEPARATOR})*\\d{1,2}${ORDINAL})` +
		`(?<word>${GAP}(?:[Ff]as[ıi]l|[Ff]asl[ıiae]|FASIL|FASL[Iİ])${ENDING})`,
	"dgu",
);

const ROMAN = "[IVX]{1,5}";
const SECTION_NUMBER = `(?:${ROMAN}|\\d{1,2})(?:${ORDINAL})?`;
// "XVI. Bölüm", "VI. veya VII. Bölümlerde", "16 ncı Bölüm".
const SECTION_BEFORE = new RegExp(
	`(?<!${WORD})(?<![\\d.,%\\\\])` +
		`(?<list>(?:${SECTION_NUMBER}${SEPARATOR})*${SECTION_NUMBER})` +
		`(?<word>${GAP}(?:[Bb]ölüm|BÖLÜM)${ENDING})`,
	"dgu",
);
// "Bölüm XVI".
const SECTION_AFTER = new RegExp(
	`(?<!${WORD})(?:Bölüm|BÖLÜM)[^\\S\\n]+(?<number>${ROMAN})(?!${WORD})`,
	"gu",
);

const SECTION_COUNT = 21;

function roman(text: string): number {
	const values: Record<string, number> = { I: 1, V: 5, X: 10 };
	let total = 0;
	for (let i = 0; i < text.length; i++) {
		const value = values[text[i] as string] ?? 0;
		total += value < (values[text[i + 1] as string] ?? 0) ? -value : value;
	}
	return total;
}

/** Where a named group of a `d` match starts. */
const startOf = (match: RegExpExecArray, group: string) =>
	(match.indices?.groups?.[group] as [number, number])[0];

function* chapters(text: string): Generator<Mention> {
	for (const match of text.matchAll(CHAPTER_AFTER)) {
		const start = startOf(match, "list");
		const items = (match.groups?.list ?? "").matchAll(/\d{1,2}/g);
		let first = true;
		for (const item of items) {
			// The first link takes the word with it: "Fasıl 39".
			const begin = first ? match.index : start + item.index;
			first = false;
			const end = start + item.index + item[0].length;
			yield { kind: "chapter", value: item[0], start: begin, end };
		}
	}
	for (const match of text.matchAll(CHAPTER_BEFORE)) {
		const list = match.groups?.list ?? "";
		const word = match.groups?.word ?? "";
		// "Not 4. Fasıl 39" is about 39, not 4; "59. Fasıl 5 no.lu" is about 59.
		CHAPTER_AFTER_HERE.lastIndex =
			startOf(match, "word") + word.length - word.trimStart().length;
		if (list.endsWith(".") && CHAPTER_AFTER_HERE.test(text)) continue;
		const start = startOf(match, "list");
		const items = [
			...list.matchAll(new RegExp(`\\d{1,2}(?:${ORDINAL})?`, "gu")),
		];
		for (const item of items) {
			yield {
				kind: "chapter",
				value: /^\d+/.exec(item[0])?.[0] ?? "",
				start: start + item.index,
				end:
					item === items.at(-1)
						? match.index + match[0].length
						: start + item.index + item[0].length,
			};
		}
	}
}

function* sections(text: string): Generator<Mention> {
	const each = new RegExp(
		`(?<number>${ROMAN}|\\d{1,2})(?<ordinal>${ORDINAL})?`,
		"gu",
	);
	for (const match of text.matchAll(SECTION_BEFORE)) {
		const start = startOf(match, "list");
		const capital = match.groups?.word?.trimStart()[0] === "B";
		const items = [...(match.groups?.list ?? "").matchAll(each)];
		for (const item of items) {
			const number = item.groups?.number ?? "";
			let value: number;
			if (/^\d+$/.test(number)) {
				// "3 bölümden" counts parts; a Bölüm is "16 ncı Bölüm".
				if (!(capital && items.at(-1)?.groups?.ordinal)) continue;
				value = Number(number);
			} else {
				value = roman(number);
			}
			yield {
				kind: "section",
				value: String(value),
				start: start + item.index,
				end:
					item === items.at(-1)
						? match.index + match[0].length
						: start + item.index + item[0].length,
			};
		}
	}
	for (const match of text.matchAll(SECTION_AFTER)) {
		yield {
			kind: "section",
			value: String(roman(match.groups?.number ?? "")),
			start: match.index,
			end: match.index + match[0].length,
		};
	}
}

function inRange({ kind, value }: Mention): boolean {
	const number = Number(value);
	if (kind === "chapter") return number > 0;
	if (kind === "section") return number > 0 && number <= SECTION_COUNT;
	return true;
}

/** The mentions of a plain run of text, in order, none overlapping. */
export function findMentions(text: string): Mention[] {
	const found: Mention[] = [
		...[...text.matchAll(DOTTED)].map((match) => ({
			kind: "code" as const,
			value: match[0].replaceAll(".", ""),
			start: match.index,
			end: match.index + match[0].length,
		})),
		...chapters(text),
		...sections(text),
	];
	found.sort((a, b) => a.start - b.start || b.end - a.end);
	const result: Mention[] = [];
	let end = 0;
	for (const mention of found) {
		if (mention.start >= end && inRange(mention)) {
			end = mention.end;
			result.push(
				mention.kind === "chapter"
					? { ...mention, value: mention.value.padStart(2, "0") }
					: mention,
			);
		}
	}
	return result;
}

const ENTITY = /^&(?:#\d+|#[xX][\da-fA-F]+|[a-zA-Z][a-zA-Z\d]*);/;

/**
 * Which characters of a text node were written as `\x` or `&…;` in its source.
 * The parser has already turned both into the plain character.
 */
function writtenSpecially(value: string, source: string) {
	const escaped = new Set<number>();
	const referenced = new Set<number>();
	let i = 0;
	let j = 0;
	while (i < source.length && j < value.length) {
		const entity = source[i] === "&" && ENTITY.exec(source.slice(i));
		if (source[i] === "\\" && source[i + 1] === value[j]) {
			escaped.add(j++);
			i += 2;
		} else if (entity && !source.startsWith(value.slice(j, j + 4), i)) {
			referenced.add(j++);
			i += entity[0].length;
		} else if (source[i] === value[j]) {
			i++;
			j++;
		} else {
			// The indent or `>` that a continued line loses.
			i++;
		}
	}
	return { escaped, referenced };
}

/**
 * The mentions of a text node that are still on. A character reference turns any
 * of them off; an escape only a dotted code (`15\.03`), since "39\. fasılda"
 * is only Markdown's way to not start a list.
 */
function mentionsOfNode(node: Text, source: string): Mention[] {
	const start = node.position?.start.offset;
	const end = node.position?.end.offset;
	// Text the site itself put there has no place in the source.
	if (start === undefined || end === undefined) return [];
	const found = findMentions(node.value);
	if (found.length === 0) return found;
	const { escaped, referenced } = writtenSpecially(
		node.value,
		source.slice(start, end),
	);
	return found.filter((mention) => {
		for (let i = mention.start; i < mention.end; i++) {
			if (referenced.has(i)) return false;
			if (mention.kind === "code" && escaped.has(i)) return false;
		}
		return true;
	});
}

/** Wraps each mention in `md-atif`; its own words stay as they were. */
export function remarkAtif() {
	return (tree: Root, file: { toString(): string }) => {
		const source = String(file);
		visit(tree, (node: Nodes, index, parent) => {
			// A link inside a link does not work.
			if (node.type === "link" || node.type === "linkReference") return SKIP;
			if (node.type !== "text" || !parent || index === undefined) return;
			const found = mentionsOfNode(node, source);
			if (found.length === 0) return;
			const parts: RootContent[] = [];
			let done = 0;
			for (const { kind, value, start, end } of found) {
				parts.push({ type: "text", value: node.value.slice(done, start) });
				parts.push({
					type: "emphasis",
					data: { hName: "md-atif", hProperties: { kind, value } },
					children: [{ type: "text", value: node.value.slice(start, end) }],
				});
				done = end;
			}
			parts.push({ type: "text", value: node.value.slice(done) });
			parent.children.splice(index, 1, ...(parts as typeof parent.children));
			return [SKIP, index + parts.length];
		});
	};
}

/** A link a Yönetici wrote to a Kod or a Bölüm; it gets the same card. */
export function siteTarget(href: string | undefined) {
	const match = /^\/(tarife|bolum)\/(\d{1,12})$/.exec(href ?? "");
	if (!match) return null;
	const [, page, digits = ""] = match;
	if (page === "tarife") return { kind: "code" as const, value: digits };
	// The API refuses a request with a Bölüm No that cannot be one.
	const no = Number(digits);
	return no >= 1 && no <= SECTION_COUNT
		? { kind: "section" as const, value: String(no) }
		: null;
}

export type AtifRequest = { codes: string[]; sections: string[] };

const processor = unified()
	.use(remarkParse)
	.use(remarkGfm)
	.use(remarkContainers)
	.use(remarkBlocks)
	.use(remarkAtif);

/** What has to be asked of the API to draw the links of `source`. */
export function atifRequest(source: string): AtifRequest {
	const codes = new Set<string>();
	const sections = new Set<string>();
	const add = (kind: string, value: string) =>
		(kind === "section" ? sections : codes).add(value);
	const tree = processor.runSync(processor.parse(source), source);
	visit(tree as Root, (node: Nodes) => {
		if (node.type === "emphasis" && node.data) {
			const { kind, value } = (
				node.data as { hProperties?: { kind: string; value: string } }
			).hProperties ?? { kind: "", value: "" };
			if (value) add(kind, value);
		}
		if (node.type === "link") {
			const target = siteTarget(node.url);
			if (target) add(target.kind, target.value);
		}
	});
	return { codes: [...codes].sort(), sections: [...sections].sort() };
}
