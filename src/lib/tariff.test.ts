import { describe, expect, it } from "vitest";
import {
	type Ancestor,
	breadcrumbOf,
	formatCode,
	fullDefinition,
	isCode,
	normalizeCode,
	parseSectionNo,
} from "./tariff";

const ancestor = (
	kind: Ancestor["kind"],
	name: string,
	rest: Partial<Ancestor> = {},
): Ancestor => ({ kind, name, no: null, code: null, level: null, ...rest });

const ancestors = [
	ancestor("section", "Canlı hayvanlar ve hayvansal ürünler", { no: 1 }),
	ancestor("node", "Canlı hayvanlar", { code: "01" }),
	ancestor("node", "Canlı atlar, eşekler:", { code: "0101" }),
	ancestor("grouping", "Atlar:"),
];

describe("formatCode", () => {
	it.each([
		["01", "01"],
		["0101", "01.01"],
		["010121", "0101.21"],
		["010121000000", "0101.21.00.00.00"],
		["01012100", "01012100"],
	])("formats %s as %s", (code, expected) => {
		expect(formatCode(code)).toBe(expected);
	});
});

describe("normalizeCode", () => {
	it.each([
		["010121000000", "010121000000"],
		["0101.21.00.00.00", "010121000000"],
		["0101 21 00 00 00", "010121000000"],
		[" 01.01 ", "0101"],
	])("reads %j as %s", (param, expected) => {
		expect(normalizeCode(param)).toBe(expected);
	});

	it.each([
		"",
		".",
		" ",
		"abc",
		"01-01",
		"01/01",
		"1e3",
	])("rejects %j", (param) => {
		expect(normalizeCode(param)).toBeNull();
	});
});

describe("URL parameters", () => {
	it("accepts digits only as a Kod", () => {
		expect(isCode("010121")).toBe(true);
		expect(["", "01.01", "abc", "..", "1e3"].some(isCode)).toBe(false);
	});

	it("reads a Bölüm No", () => {
		expect(parseSectionNo("10")).toBe(10);
		expect(["", "abc", "1.5", "-1", "100"].map(parseSectionNo)).toEqual([
			null,
			null,
			null,
			null,
			null,
		]);
	});
});

describe("breadcrumbOf", () => {
	it("keeps the section and coded ancestors", () => {
		expect(breadcrumbOf(ancestors)).toEqual([
			{ kind: "section", no: 1, name: "Canlı hayvanlar ve hayvansal ürünler" },
			{ kind: "node", code: "01", name: "Canlı hayvanlar" },
			{ kind: "node", code: "0101", name: "Canlı atlar, eşekler:" },
		]);
	});
});

describe("fullDefinition", () => {
	it("chains coded and grouping names, without the section", () => {
		expect(fullDefinition(ancestors, "Damızlıklar")).toBe(
			"Canlı hayvanlar › Canlı atlar, eşekler › Atlar › Damızlıklar",
		);
	});
});
