/**
 * The `/` menu's blocks. A command is a snippet (CodeMirror's `${1:field}`
 * syntax, Tab moves between fields) or a function that edits the document.
 * Other features add to the menu by passing their own commands to the editor.
 */
import { type Completion, snippet } from "@codemirror/autocomplete";
import type { EditorState, TransactionSpec } from "@codemirror/state";
import { messages } from "./messages";

/** What a command is given: the document, and the `/query` to replace. */
export type SlashContext = {
	state: EditorState;
	/** Start of the `/`. */
	from: number;
	/** End of what was typed after it. */
	to: number;
};

export type SlashCommand = {
	label: string;
	detail?: string;
	/** Extra words that find it besides its label. */
	keywords?: string;
	/** A snippet template, or the edit to make in place of `/query`. */
	apply: string | ((context: SlashContext) => TransactionSpec);
};

const t = messages.markdown.snippets;

/** The number a new footnote gets: one above the highest in the text. */
export function nextFootnote(doc: string): number {
	let highest = 0;
	for (const [, n] of doc.matchAll(/\[\^(\d+)\]/g)) {
		highest = Math.max(highest, Number(n));
	}
	return highest + 1;
}

/** A reference at the cursor and its note at the end, the cursor in the note. */
export function footnoteEdit({
	state,
	from,
	to,
}: SlashContext): TransactionSpec {
	const doc = state.doc.toString();
	const n = nextFootnote(doc);
	const reference = `[^${n}]`;
	const note = `\n\n[^${n}]: `;
	// The note goes after everything, trailing newlines aside.
	const tail = doc.slice(to);
	const end = doc.length - (tail.length - tail.trimEnd().length);
	return {
		changes: [
			{ from, to, insert: reference },
			{ from: end, to: doc.length, insert: `${note}\n` },
		],
		selection: {
			anchor: end - (to - from) + reference.length + note.length,
		},
	};
}

export const defaultSlashCommands: SlashCommand[] = [
	{
		...messages.markdown.slash.tabs,
		keywords: "tabs sekme",
		apply: `::::tabs\n:::tab{title="\${1:${t.firstTab}}"}\n\${2:${t.content}}\n:::\n:::tab{title="\${3:${t.secondTab}}"}\n\${4:${t.content}}\n:::\n::::\n`,
	},
	{
		...messages.markdown.slash.accordion,
		keywords: "accordion akordiyon",
		apply: `:::accordion{title="\${1:${t.title}}"}\n\${2:${t.content}}\n:::\n`,
	},
	{
		...messages.markdown.slash.info,
		keywords: "info bilgi kutu",
		apply: `:::info\n\${1:${t.info}}\n:::\n`,
	},
	{
		...messages.markdown.slash.warning,
		keywords: "warning uyari uyarı kutu",
		apply: `:::warning\n\${1:${t.warning}}\n:::\n`,
	},
	{
		...messages.markdown.slash.table,
		keywords: "table tablo",
		apply: `| \${1:${t.column} 1} | \${2:${t.column} 2} |\n| --- | --- |\n| \${3:${t.cell}} | \${4:${t.cell}} |\n`,
	},
	{
		...messages.markdown.slash.kod,
		keywords: "kod kart gtip",
		apply: `:::kod{code="\${1:0101}"}\n:::\n`,
	},
	{
		...messages.markdown.slash.footnote,
		keywords: "footnote dipnot",
		apply: footnoteEdit,
	},
];

const fold = (text: string) => text.toLocaleLowerCase("tr");

/** The commands whose label or keywords hold what was typed after the `/`. */
export function matchCommands(
	commands: SlashCommand[],
	query: string,
): SlashCommand[] {
	const wanted = fold(query);
	return commands.filter((command) =>
		fold(`${command.label} ${command.keywords ?? ""}`).includes(wanted),
	);
}

/**
 * The commands as CodeMirror completions. They are offered from just after the
 * `/`, so `apply` also removes it.
 */
export function slashCompletions(commands: SlashCommand[]): Completion[] {
	return commands.map((command) => {
		const { apply } = command;
		const run: Completion["apply"] =
			typeof apply === "string"
				? (view, completion, from, to) =>
						snippet(apply)(view, completion, from - 1, to)
				: (view, _completion, from, to) =>
						view.dispatch({
							...apply({ state: view.state, from: from - 1, to }),
							userEvent: "input.complete",
							scrollIntoView: true,
						});
		return {
			label: command.label,
			detail: command.detail,
			type: "keyword",
			apply: run,
		};
	});
}
