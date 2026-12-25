import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ItemDescription, ItemFacts, LONG_DESCRIPTION } from "./item-fields";
import { Markdown } from "./markdown/markdown";

const description = (source: string | null | undefined) =>
	renderToStaticMarkup(<ItemDescription source={source} />);
const facts = (unit?: string | null, legalLimit?: string | null) =>
	renderToStaticMarkup(<ItemFacts unit={unit} legalLimit={legalLimit} />);

describe("ItemFacts", () => {
	it("draws nothing while neither field is filled in", () => {
		expect(facts(null, null)).toBe("");
		expect(facts()).toBe("");
	});

	it("shows only the field that is filled in", () => {
		expect(facts("Adet", null)).toContain("Ölçü Birimi");
		expect(facts("Adet", null)).not.toContain("Kanuni Vergi Haddi");
		expect(facts(null, "12.5")).toContain("Kanuni Vergi Haddi");
		expect(facts(null, "12.5")).not.toContain("Ölçü Birimi");
	});

	it('shows "Birim yok" and a limit of 0 as values', () => {
		const html = facts("Birim yok", "0");
		expect(html).toContain(">Birim yok<");
		expect(html).toContain(">%0<");
	});

	it("says that the limit is not the applied Gümrük Vergisi", () => {
		const html = facts(null, "12.5");
		expect(html).toContain("%12,5");
		expect(html).toContain("bilgi amaçlı");
		expect(html).toContain("Uygulanan Gümrük Vergisi değildir");
	});

	// The e2e tests find the rates' warning and table by these roles.
	it("adds no note and no table to the page", () => {
		const html = facts("Adet", "5");
		expect(html).not.toContain('role="note"');
		expect(html).not.toContain("<table");
	});
});

describe("ItemDescription", () => {
	it("draws nothing without a text", () => {
		expect(description(null)).toBe("");
		expect(description(undefined)).toBe("");
		expect(description("")).toBe("");
	});

	it("shows a short text openly, as Markdown", () => {
		const html = description("**Canlı** hayvanlar");
		expect(html).toContain("<strong>Canlı</strong>");
		expect(html).not.toContain("<details");
	});

	it("closes a long text, which stays whole in the HTML", () => {
		const note = `${"uzun not ".repeat(LONG_DESCRIPTION / 8)}son cümle`;
		const html = description(note);
		expect(html).toContain("<details");
		expect(html).not.toContain("<details open");
		expect(html).toContain("son cümle");
	});

	it("keeps the numbers of numbered and nested paragraphs", () => {
		const html = description("3. üç\n\n   1. alt\n\n4. dört");
		expect(html).toContain('start="3"');
		expect(html.match(/<ol/g)).toHaveLength(2);
	});

	it("puts its headings under the sheet's own", () => {
		const html = description("# Notlar\n\n#### Alt\n\nx");
		expect(html).not.toContain("<h1");
		expect(html).toMatch(/<h3[^>]*>Notlar/);
		expect(html).toMatch(/<h6[^>]*>Alt/);
	});

	it("leaves a Yazı's headings as they are", () => {
		expect(renderToStaticMarkup(<Markdown source="# Başlık" />)).toContain(
			"<h1",
		);
	});
});
