import { EditorState, type TransactionSpec } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { insertLink, toggleInline, toggleLines } from "./markdown-format";

/** `|` marks the cursor, or both ends of the selection. */
function run(command: (state: EditorState) => TransactionSpec, marked: string) {
	const anchor = marked.indexOf("|");
	const last = marked.lastIndexOf("|");
	const head = last === anchor ? anchor : last - 1;
	const state = EditorState.create({
		doc: marked.replaceAll("|", ""),
		selection: { anchor, head },
	});
	const next = state.update(command(state)).state;
	const { from, to } = next.selection.main;
	const doc = next.doc.toString();
	const ends = from === to ? [from] : [from, to];
	return ends.reduceRight(
		(text, at) => `${text.slice(0, at)}|${text.slice(at)}`,
		doc,
	);
}

const bold = (state: EditorState) => toggleInline(state, "**");
const italic = (state: EditorState) => toggleInline(state, "*");

describe("toggleInline", () => {
	it("wraps the selection and keeps it selected", () => {
		expect(run(bold, "a |word| b")).toBe("a **|word|** b");
	});

	it("leaves the cursor between the marks when nothing is selected", () => {
		expect(run(bold, "a |")).toBe("a **|**");
	});

	it("takes the marks off, inside or outside the selection", () => {
		expect(run(bold, "a **|word|** b")).toBe("a |word| b");
		expect(run(bold, "a |**word**| b")).toBe("a |word| b");
		expect(run(italic, "*|word|*")).toBe("|word|");
	});

	it("tells italic from bold", () => {
		expect(run(italic, "**|word|**")).toBe("***|word|***");
		expect(run(italic, "***|word|***")).toBe("**|word|**");
	});

	it("leaves the space a double click picks up outside the marks", () => {
		expect(run(bold, "|word |next")).toBe("**|word|** next");
	});
});

describe("toggleLines", () => {
	const heading = (s: EditorState) => toggleLines(s, "heading");
	const bullet = (s: EditorState) => toggleLines(s, "bullet");
	const numbered = (s: EditorState) => toggleLines(s, "number");
	const quote = (s: EditorState) => toggleLines(s, "quote");

	it("marks an empty line and puts the cursor after the mark", () => {
		expect(run(bullet, "|")).toBe("- |");
	});

	it("marks every selected line, skipping blank ones", () => {
		expect(run(numbered, "|one\n\ntwo|")).toBe("1. |one\n\n2. two|");
	});

	it("takes the marks off when every line has one", () => {
		expect(run(bullet, "|- one\n- two|")).toBe("|one\ntwo|");
	});

	it("swaps one kind of mark for another", () => {
		expect(run(numbered, "|- one\n- two|")).toBe("|1. one\n2. two|");
		expect(run(heading, "### Ti|tle")).toBe("## Ti|tle");
	});

	it("leaves out the line a selection only reaches the start of", () => {
		expect(run(quote, "|one\n|two")).toBe("> |one\n|two");
	});
});

describe("insertLink", () => {
	const link = (s: EditorState) => insertLink(s, "bağlantı metni");

	it("selects the address to type over, for selected text", () => {
		expect(run(link, "see |this|")).toBe("see [this](|https://|)");
	});

	it("selects the text to type over, when nothing is selected", () => {
		expect(run(link, "see |")).toBe("see [|bağlantı metni|](https://)");
	});
});
