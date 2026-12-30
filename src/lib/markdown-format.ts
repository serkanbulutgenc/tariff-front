/** What the editor's toolbar does to the document: each a pure edit. */
import {
	EditorSelection,
	type EditorState,
	type TransactionSpec,
} from "@codemirror/state";
import { findMentions } from "./atif";

export type LineMark = "heading" | "bullet" | "number" | "quote";

/** Whether the run of asterisks next to the text already holds `mark`. */
function holds(run: number, mark: "*" | "**") {
	// One is italic, two are bold, three are both.
	return mark === "**" ? run >= 2 : run % 2 === 1;
}

/** Bold or italic around the selection, or off again. */
export function toggleInline(
	state: EditorState,
	mark: "*" | "**",
): TransactionSpec {
	let { from, to } = state.selection.main;
	// A space just inside the marks would stop them working.
	const picked = state.sliceDoc(from, to);
	from += picked.length - picked.trimStart().length;
	to = Math.max(from, to - (picked.length - picked.trimEnd().length));

	const doc = state.doc.toString();
	let start = from;
	while (start > 0 && doc[start - 1] === "*") start--;
	let end = to;
	while (doc[end] === "*") end++;
	const size = mark.length;

	if (holds(Math.min(from - start, end - to), mark)) {
		return {
			changes: [
				{ from: from - size, to: from },
				{ from: to, to: to + size },
			],
			selection: EditorSelection.range(from - size, to - size),
		};
	}
	const text = doc.slice(from, to);
	const lead = /^\**/.exec(text)?.[0].length ?? 0;
	const tail = /\**$/.exec(text)?.[0].length ?? 0;
	if (lead < text.length && holds(Math.min(lead, tail), mark)) {
		return {
			changes: [
				{ from, to: from + size },
				{ from: to - size, to },
			],
			selection: EditorSelection.range(from, to - 2 * size),
		};
	}
	return {
		changes: [
			{ from, insert: mark },
			{ from: to, insert: mark },
		],
		selection: EditorSelection.range(from + size, to + size),
	};
}

const marks: Record<LineMark, RegExp> = {
	heading: /^## /,
	bullet: /^[-*+] /,
	number: /^\d+\. /,
	quote: /^> ?/,
};
/** Marks that give way to each other; a quote goes around them. */
const blockMark = /^(#{1,6} |[-*+] |\d+\. )/;

/** A heading, list or quote mark on every selected line, or off again. */
export function toggleLines(
	state: EditorState,
	kind: LineMark,
): TransactionSpec {
	const { from, to, empty } = state.selection.main;
	const first = state.doc.lineAt(from).number;
	const end = state.doc.lineAt(to);
	const last = !empty && to === end.from ? end.number - 1 : end.number;
	const all = Array.from({ length: last - first + 1 }, (_, i) =>
		state.doc.line(first + i),
	);
	const written = all.filter((line) => line.text.trim() !== "");
	const lines = written.length > 0 ? written : all.slice(0, 1);
	const off = lines.every((line) => marks[kind].test(line.text));

	const changes = state.changes(
		lines.map((line, index) => {
			const old = (off || kind === "quote" ? marks[kind] : blockMark).exec(
				line.text,
			)?.[0];
			const insert = off
				? ""
				: {
						heading: "## ",
						bullet: "- ",
						number: `${index + 1}. `,
						quote: "> ",
					}[kind];
			return { from: line.from, to: line.from + (old?.length ?? 0), insert };
		}),
	);
	return { changes, selection: state.selection.map(changes, 1) };
}

const address = "https://";

/** A link around the selection, with what is still to be typed selected. */
export function insertLink(
	state: EditorState,
	placeholder: string,
): TransactionSpec {
	const { from, to } = state.selection.main;
	const text = state.sliceDoc(from, to);
	const label = text || placeholder;
	const insert = `[${label}](${address})`;
	const at = text ? from + label.length + 3 : from + 1;
	return {
		changes: { from, to, insert },
		selection: EditorSelection.range(
			at,
			at + (text ? address.length : label.length),
		),
	};
}

/**
 * A link to the Kod or Bölüm that the selection names, for a mention the site
 * does not find itself. Without one, the Kod is what is left to type.
 */
export function linkToCode(
	state: EditorState,
	placeholder: string,
): TransactionSpec {
	const { from, to } = state.selection.main;
	const text = state.sliceDoc(from, to).trim();
	const [mention] = findMentions(text);
	const digits = /^\d[\d.\s]*$/.test(text) ? text.replace(/\D/g, "") : "";
	const path = mention?.kind === "section" ? "/bolum/" : "/tarife/";
	const code = mention?.value ?? digits;
	const label = state.sliceDoc(from, to) || placeholder;
	const insert = `[${label}](${path}${code})`;
	const cursor = from + insert.length - 1;
	return {
		changes: { from, to, insert },
		selection: code
			? EditorSelection.cursor(from + insert.length)
			: EditorSelection.cursor(cursor),
	};
}

/**
 * Turns off the automatic link of every mention the selection touches: `15\.03`
 * for a dotted code, a character reference in a "Fasıl" or "Bölüm". Visitors
 * read the same text as before.
 */
export function unlinkMentions(state: EditorState): TransactionSpec {
	const { from, to } = state.selection.main;
	const start = state.doc.lineAt(from).from;
	const text = state.sliceDoc(start, state.doc.lineAt(to).to);
	const changes: { from: number; to: number; insert: string }[] = [];
	for (const mention of findMentions(text)) {
		const at = start + mention.start;
		if (at > to || start + mention.end < from) continue;
		const written = text.slice(mention.start, mention.end);
		if (mention.kind === "code") {
			for (const dot of written.matchAll(/\./g)) {
				const here = at + dot.index;
				changes.push({ from: here, to: here, insert: "\\" });
			}
			continue;
		}
		const number = /\d|[IVX]/.exec(written);
		if (!number) continue;
		const here = at + number.index;
		const insert = `&#${number[0].charCodeAt(0)};`;
		changes.push({ from: here, to: here + 1, insert });
	}
	const set = state.changes(changes);
	return { changes: set, selection: state.selection.map(set, 1) };
}
