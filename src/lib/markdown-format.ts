/** What the editor's toolbar does to the document: each a pure edit. */
import {
	EditorSelection,
	type EditorState,
	type TransactionSpec,
} from "@codemirror/state";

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
