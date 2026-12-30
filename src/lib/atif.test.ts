import { EditorSelection, EditorState } from "@codemirror/state";
import { describe, expect, it } from "vitest";
import { atifRequest, findMentions, siteTarget } from "./atif";
import cases from "./fixtures/atif_cases.json";
import { linkToCode, unlinkMentions } from "./markdown-format";

describe("findMentions, the cases shared with the back end", () => {
	it.each(cases)("$text", ({ text, mentions }) => {
		const found = findMentions(text).map((m) => [
			m.kind,
			m.value,
			text.slice(m.start, m.end),
		]);
		expect(found).toEqual(mentions);
	});
});

describe("atifRequest", () => {
	it("asks for each target once, the Yönetici's own links included", () => {
		const source =
			"28.44, 28.44, Fasıl 39, XVI. Bölüm, [bak](/tarife/010121) [b](/bolum/01)";
		expect(atifRequest(source)).toEqual({
			codes: ["010121", "2844", "39"],
			sections: ["1", "16"],
		});
	});

	it("leaves code and links alone", () => {
		const source = "`28.44` [28.45](https://a.tr)\n\n```\n39.01\n```";
		expect(atifRequest(source).codes).toEqual([]);
	});

	it("keeps an escaped code off and its unescaped twin on", () => {
		expect(atifRequest("15\\.03 ve 16.03").codes).toEqual(["1603"]);
		expect(atifRequest("> - 15\\.03\n> ve 15.03").codes).toEqual(["1503"]);
	});

	it("links a Fasıl behind an escaped ordinal dot", () => {
		expect(atifRequest("39\\. fasılda yer alırlar").codes).toEqual(["39"]);
	});

	it("keeps a mention with a character reference off", () => {
		expect(atifRequest("Fasıl &#51;9, 40 ve XVI&#46; Bölüm").codes).toEqual([
			"40",
		]);
		expect(atifRequest("A &amp; B: Fasıl 39").codes).toEqual(["39"]);
	});

	it("reads tables and block content", () => {
		const source = "| a |\n| - |\n| 28.44 |\n\n:::info\n28.45\n:::";
		expect(atifRequest(source).codes).toEqual(["2844", "2845"]);
	});
});

it("siteTarget knows only Kod and Bölüm pages", () => {
	expect(siteTarget("/tarife/3304")).toEqual({ kind: "code", value: "3304" });
	expect(siteTarget("/bolum/07")).toEqual({ kind: "section", value: "7" });
	expect(siteTarget("/yazilar/x")).toBeNull();
	for (const href of ["/bolum/0", "/bolum/22", "/bolum/123"]) {
		expect(siteTarget(href)).toBeNull();
	}
	expect(siteTarget("https://a.tr/tarife/01")).toBeNull();
});

/** `doc` with the text between `^` marks selected. */
function edited(doc: string, edit: typeof unlinkMentions) {
	const from = doc.indexOf("^");
	const to = doc.lastIndexOf("^") - 1;
	const state = EditorState.create({
		doc: doc.replaceAll("^", ""),
		selection: EditorSelection.range(from, Math.max(from, to)),
	});
	return state.update(edit(state)).state.doc.toString();
}

describe("the editor's buttons", () => {
	it("turns a mention off so that it is not found again", () => {
		for (const [doc, result] of [
			["saat ^17.00^ ve 18.00", "saat 17\\.00 ve 18.00"],
			["02^^01.10.00", "0201\\.10\\.00"],
			["^Fasıl 39^, 40", "Fasıl &#51;9, 40"],
			["^XVI. Bölüm^", "&#88;VI. Bölüm"],
		]) {
			expect(edited(doc as string, unlinkMentions)).toBe(result);
		}
		expect(atifRequest("&#88;VI. Bölüm").sections).toEqual([]);
	});

	it("links the selection to its Kod or Bölüm", () => {
		const link = (s: EditorState) => linkToCode(s, "kod");
		expect(edited("^010121^", link)).toBe("[010121](/tarife/010121)");
		expect(edited("^XVI. Bölüm^", link)).toBe("[XVI. Bölüm](/bolum/16)");
		expect(edited("^atlar^", link)).toBe("[atlar](/tarife/)");
	});
});
