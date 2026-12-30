/**
 * The CodeMirror 6 editor for a Yazı's Markdown. It touches the DOM, so load it
 * on the client only (see `YaziBody`, which lazy-loads it).
 *
 * Extension points: `slashCommands` adds blocks to the `/` menu, `extensions`
 * adds CodeMirror extensions, and the `ref` handle inserts text where the
 * cursor is (for an image or an attachment, say).
 */
import {
	autocompletion,
	type CompletionContext,
	type CompletionResult,
	completionKeymap,
} from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import {
	EditorState,
	type Extension,
	type TransactionSpec,
} from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import {
	Bold,
	Hash,
	Heading2,
	Italic,
	Link,
	List,
	ListOrdered,
	Quote,
	Unlink,
} from "lucide-react";
import { type Ref, useEffect, useImperativeHandle, useRef } from "react";
import { Button } from "#/components/ui/button";
import {
	insertLink,
	linkToCode,
	toggleInline,
	toggleLines,
	unlinkMentions,
} from "#/lib/markdown-format";
import {
	defaultSlashCommands,
	matchCommands,
	type SlashCommand,
	slashCompletions,
} from "#/lib/markdown-slash";
import { messages } from "#/lib/messages";

export type MarkdownEditorHandle = {
	/** Puts `text` at the cursor, or over the selection, and focuses. */
	insert: (text: string) => void;
	focus: () => void;
};

export type MarkdownEditorProps = {
	value: string;
	onChange: (value: string) => void;
	onBlur?: () => void;
	/** Longer text is refused, as the textarea's `maxLength` did. */
	maxLength?: number;
	/** The id of the element that names the editor. */
	labelledBy?: string;
	describedBy?: string;
	/** Read once, when the editor is made. */
	slashCommands?: SlashCommand[];
	/** Read once, when the editor is made. */
	extensions?: Extension[];
	ref?: Ref<MarkdownEditorHandle>;
};

/** `/` at the start of a line or after a space; not in `https://`. */
export function slashSource(commands: SlashCommand[]) {
	return (context: CompletionContext): CompletionResult | null => {
		const typed = context.matchBefore(/(?:^|\s)\/[^\s/]*$/u);
		if (!typed) return null;
		const slash = typed.from + typed.text.indexOf("/");
		const query = context.state.sliceDoc(slash + 1, context.pos);
		const found = matchCommands(commands, query);
		if (found.length === 0) return null;
		return {
			from: slash + 1,
			options: slashCompletions(found),
			filter: false,
		};
	};
}

const highlight = HighlightStyle.define([
	{ tag: tags.heading, fontWeight: "bold" },
	{ tag: tags.strong, fontWeight: "bold" },
	{ tag: tags.emphasis, fontStyle: "italic" },
	{ tag: tags.link, textDecoration: "underline" },
	{ tag: tags.url, textDecoration: "underline" },
	{ tag: tags.monospace, opacity: "0.85" },
	{ tag: tags.processingInstruction, opacity: "0.6" },
	{ tag: tags.quote, opacity: "0.75" },
]);

const t = messages.markdown.toolbar;

const tools: {
	label: string;
	Icon: typeof Bold;
	edit: (state: EditorState) => TransactionSpec;
}[] = [
	{ label: t.bold, Icon: Bold, edit: (s) => toggleInline(s, "**") },
	{ label: t.italic, Icon: Italic, edit: (s) => toggleInline(s, "*") },
	{ label: t.heading, Icon: Heading2, edit: (s) => toggleLines(s, "heading") },
	{ label: t.bullet, Icon: List, edit: (s) => toggleLines(s, "bullet") },
	{ label: t.number, Icon: ListOrdered, edit: (s) => toggleLines(s, "number") },
	{ label: t.quote, Icon: Quote, edit: (s) => toggleLines(s, "quote") },
	{ label: t.link, Icon: Link, edit: (s) => insertLink(s, t.linkText) },
	{ label: t.codeLink, Icon: Hash, edit: (s) => linkToCode(s, t.codeLinkText) },
	{ label: t.noLink, Icon: Unlink, edit: unlinkMentions },
];

/** Colours come from the site's tokens, so dark mode needs nothing more. */
const theme = EditorView.theme({
	"&": {
		color: "var(--foreground)",
		backgroundColor: "transparent",
		border: "1px solid var(--input)",
		borderRadius: "0.375rem",
		fontSize: "0.875rem",
	},
	"&.cm-focused": {
		outline: "none",
		borderColor: "var(--ring)",
		boxShadow: "0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent)",
	},
	".cm-scroller": {
		fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
		lineHeight: "1.6",
	},
	".cm-content": {
		minHeight: "16rem",
		padding: "0.5rem 0.75rem",
		caretColor: "var(--foreground)",
	},
	".cm-cursor": { borderLeftColor: "var(--foreground)" },
	"&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground":
		{ background: "color-mix(in oklab, var(--ring) 35%, transparent)" },
	".cm-tooltip": {
		border: "1px solid var(--border)",
		borderRadius: "0.375rem",
		backgroundColor: "var(--popover)",
		color: "var(--popover-foreground)",
	},
	".cm-tooltip-autocomplete > ul": {
		fontFamily: "inherit",
	},
	".cm-tooltip-autocomplete > ul > li": { padding: "0.25rem 0.5rem" },
	".cm-tooltip-autocomplete > ul > li[aria-selected]": {
		background: "var(--accent)",
		color: "var(--accent-foreground)",
	},
	".cm-completionDetail": { marginLeft: "0.75rem", opacity: "0.7" },
	".cm-completionIcon": { display: "none" },
});

export function MarkdownEditor({
	value,
	onChange,
	onBlur,
	maxLength,
	labelledBy,
	describedBy,
	slashCommands = defaultSlashCommands,
	extensions = [],
	ref,
}: MarkdownEditorProps) {
	const host = useRef<HTMLDivElement>(null);
	const view = useRef<EditorView | null>(null);
	// The latest callbacks, so the editor is made once.
	const handlers = useRef({ onChange, onBlur });
	handlers.current = { onChange, onBlur };
	const initial = useRef({ value, slashCommands, extensions });

	useImperativeHandle(ref, () => ({
		insert(text) {
			const editor = view.current;
			if (!editor) return;
			const { from, to } = editor.state.selection.main;
			editor.dispatch({
				changes: { from, to, insert: text },
				selection: { anchor: from + text.length },
				userEvent: "input",
				scrollIntoView: true,
			});
			editor.focus();
		},
		focus: () => view.current?.focus(),
	}));

	// biome-ignore lint/correctness/useExhaustiveDependencies: made once; see `initial`
	useEffect(() => {
		const parent = host.current;
		if (!parent) return;
		const start = initial.current;
		const editor = new EditorView({
			parent,
			state: EditorState.create({
				doc: start.value,
				extensions: [
					history(),
					keymap.of([...completionKeymap, ...defaultKeymap, ...historyKeymap]),
					markdown({ base: markdownLanguage }),
					syntaxHighlighting(highlight),
					autocompletion({
						override: [slashSource(start.slashCommands)],
						icons: false,
						tooltipClass: () => "cm-slash-menu",
					}),
					EditorView.lineWrapping,
					theme,
					EditorView.contentAttributes.of({
						"aria-label": messages.markdown.editor,
						...(labelledBy && { "aria-labelledby": labelledBy }),
						...(describedBy && { "aria-describedby": describedBy }),
						spellcheck: "true",
						lang: "tr",
					}),
					...(maxLength === undefined
						? []
						: [
								EditorState.transactionFilter.of((transaction) =>
									transaction.docChanged &&
									transaction.newDoc.length > maxLength
										? []
										: transaction,
								),
							]),
					EditorView.updateListener.of((update) => {
						if (update.docChanged) {
							handlers.current.onChange(update.state.doc.toString());
						}
					}),
					EditorView.domEventHandlers({
						blur: () => {
							handlers.current.onBlur?.();
						},
					}),
					...start.extensions,
				],
			}),
		});
		view.current = editor;
		return () => {
			editor.destroy();
			view.current = null;
		};
	}, []);

	// A value set from outside (not typed here) replaces the document.
	useEffect(() => {
		const editor = view.current;
		if (editor && editor.state.doc.toString() !== value) {
			editor.dispatch({
				changes: { from: 0, to: editor.state.doc.length, insert: value },
			});
		}
	}, [value]);

	function format(edit: (state: EditorState) => TransactionSpec) {
		const editor = view.current;
		if (!editor) return;
		editor.dispatch({
			...edit(editor.state),
			userEvent: "input.format",
			scrollIntoView: true,
		});
		editor.focus();
	}

	return (
		<div className="flex flex-col gap-1">
			<fieldset aria-label={t.label} className="flex min-w-0 flex-wrap gap-1">
				{tools.map(({ label, Icon, edit }) => (
					<Button
						key={label}
						type="button"
						variant="outline"
						size="icon-sm"
						aria-label={label}
						title={label}
						// The editor keeps its focus and selection.
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => format(edit)}
					>
						<Icon aria-hidden="true" />
					</Button>
				))}
			</fieldset>
			<div ref={host} data-slot="markdown-editor" />
		</div>
	);
}

export default MarkdownEditor;
