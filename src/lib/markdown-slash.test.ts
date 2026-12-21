import type { Completion } from "@codemirror/autocomplete";
import { EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { describe, expect, it } from "vitest";
import {
	defaultSlashCommands,
	footnoteEdit,
	matchCommands,
	nextFootnote,
	slashCompletions,
} from "./markdown-slash";

/** Types `/query` into `doc` at `at` and runs the command the way the menu does. */
function choose(label: string, doc: string, query: string, at = doc.length) {
	const typed = `${doc.slice(0, at)}/${query}${doc.slice(at)}`;
	let state = EditorState.create({ doc: typed });
	const view = {
		get state() {
			return state;
		},
		dispatch: (spec: Parameters<EditorState["update"]>[0]) => {
			state = state.update(spec).state;
		},
	} as unknown as EditorView;
	const completion = slashCompletions(defaultSlashCommands).find(
		(c) => c.label === label,
	) as Completion;
	const apply = completion.apply as (
		view: EditorView,
		completion: Completion,
		from: number,
		to: number,
	) => void;
	// The menu's `from` is just after the slash.
	apply(view, completion, at + 1, at + 1 + query.length);
	return state;
}

describe("matchCommands", () => {
	it("finds by label, ignoring case and Turkish dotted letters", () => {
		expect(
			matchCommands(defaultSlashCommands, "SEK").map((c) => c.label),
		).toEqual(["Sekmeler"]);
		expect(matchCommands(defaultSlashCommands, "uyarı")[0]?.label).toBe(
			"Uyarı kutusu",
		);
	});

	it("finds by keyword, and lists everything for an empty query", () => {
		expect(matchCommands(defaultSlashCommands, "table")[0]?.label).toBe(
			"Tablo",
		);
		expect(matchCommands(defaultSlashCommands, "")).toHaveLength(
			defaultSlashCommands.length,
		);
		expect(matchCommands(defaultSlashCommands, "yok böyle")).toEqual([]);
	});
});

describe("snippets", () => {
	it("inserts tabs the renderer reads, replacing the /query", () => {
		const state = choose("Sekmeler", "", "sek");
		const text = state.doc.toString();
		expect(text.startsWith('::::tabs\n:::tab{title="Birinci sekme"}')).toBe(
			true,
		);
		expect(text).not.toContain("/sek");
		expect(text).toContain(':::tab{title="İkinci sekme"}');
		expect(text.trimEnd().endsWith("::::")).toBe(true);
	});

	it.each([
		["Akordeon", ':::accordion{title="Başlık"}'],
		["Bilgi kutusu", ":::info\nBilgi metni\n:::"],
		["Uyarı kutusu", ":::warning\nUyarı metni\n:::"],
		["Tablo", "| Sütun 1 | Sütun 2 |\n| --- | --- |"],
	])("inserts %s", (label, expected) => {
		expect(choose(label, "", "").doc.toString()).toContain(expected);
	});
});

describe("footnotes", () => {
	it("numbers from one, then above the highest", () => {
		expect(nextFootnote("")).toBe(1);
		expect(nextFootnote("a[^1] b[^3]\n\n[^1]: x\n[^3]: y")).toBe(4);
	});

	it("puts the reference at the cursor and the note at the end", () => {
		const state = choose("Dipnot", "Metin", "dip", 5);
		expect(state.doc.toString()).toBe("Metin[^1]\n\n[^1]: \n");
		// The cursor waits in the note.
		expect(state.selection.main.head).toBe("Metin[^1]\n\n[^1]: ".length);
	});

	it("keeps the rest of the text and goes below it", () => {
		const doc = "Önce \n\nSonra metin\n\n[^1]: eski\n\n";
		const state = choose("Dipnot", doc, "d", 5);
		const text = state.doc.toString();
		expect(text.startsWith("Önce [^2]\n\nSonra metin")).toBe(true);
		expect(text).toContain("[^1]: eski\n\n[^2]: \n");
		expect(state.selection.main.head).toBe(text.indexOf("[^2]: ") + 6);
	});

	it("is a plain edit that can be applied to a state", () => {
		const state = EditorState.create({ doc: "/d" });
		const next = state.update(footnoteEdit({ state, from: 0, to: 2 })).state;
		expect(next.doc.toString()).toBe("[^1]\n\n[^1]: \n");
	});
});
