import { describe, expect, it } from "vitest";
import type { Rate } from "./rates";
import { isCalculatorVariant } from "./seo";
import {
	chosenCountry,
	countryScore,
	highlightedGroups,
	membersUnknown,
	offeredCountries,
	parseUlkeSearch,
} from "./ulke";

const rate = (code: string, ...members: string[]): Rate => ({
	group: { code, name: code, description: "" },
	calculable: true,
	rate: "10",
	raw: null,
	emy_rate: null,
	members: members.map((country) => ({ country, note: null })),
});

const countries = [
	{ code: "TR", name: "Türkiye" },
	{ code: "CN", name: "Çin" },
	{ code: "DZ", name: "Cezayir" },
	{ code: "IQ", name: "Irak" },
	{ code: "IR", name: "İran" },
];

describe("parseUlkeSearch", () => {
	it("reads a two-letter code, in either case", () => {
		expect(parseUlkeSearch({ ulke: "MY" })).toEqual({ ulke: "MY" });
		expect(parseUlkeSearch({ ulke: "in" })).toEqual({ ulke: "IN" });
	});

	it.each([undefined, "", "M", "MYS", "1A", 12])("drops %j", (ulke) => {
		expect(parseUlkeSearch({ ulke })).toEqual({});
	});

	it("is not a calculator state, so the page stays indexable", () => {
		expect(isCalculatorVariant(parseUlkeSearch({ ulke: "MY" }))).toBe(false);
	});
});

describe("offeredCountries", () => {
	it("leaves Türkiye out and sorts as Turkish does", () => {
		expect(offeredCountries(countries).map((country) => country.name)).toEqual([
			"Cezayir",
			"Çin",
			"Irak",
			"İran",
		]);
	});
});

describe("chosenCountry", () => {
	it("is none for Türkiye or an unknown code", () => {
		expect(chosenCountry(countries, "CN")?.name).toBe("Çin");
		expect(chosenCountry(countries, "TR")).toBeUndefined();
		expect(chosenCountry(countries, "ZZ")).toBeUndefined();
		expect(chosenCountry(countries, undefined)).toBeUndefined();
	});
});

describe("highlightedGroups", () => {
	const rates = [
		rate("DU"),
		rate("MLZ", "MY"),
		rate("D_8", "MY", "IR"),
		rate("OTDU"),
	];

	it("is every group that has the Ülke", () => {
		expect(highlightedGroups(rates, "MY")).toEqual(["MLZ", "D_8"]);
	});

	it("is nothing when no group has it and there is no DU row", () => {
		expect(highlightedGroups([rate("GUR", "GE")], "MY")).toEqual([]);
	});

	it("is DU only when no group of the GTİP has it", () => {
		expect(highlightedGroups(rates, "BR")).toEqual(["DU"]);
		expect(highlightedGroups([rate("DU"), rate("GUR", "GE")], "MY")).toEqual([
			"DU",
		]);
	});
});

describe("membersUnknown", () => {
	it("is an empty group other than DU", () => {
		expect(membersUnknown(rate("OTDU"))).toBe(true);
		expect(membersUnknown(rate("DU"))).toBe(false);
		expect(membersUnknown(rate("MLZ", "MY"))).toBe(false);
	});
});

describe("countryScore", () => {
	it.each([
		["Çin", "cin"],
		["Şili", "sili"],
		["İran", "iran"],
		["İran", "IRAN"],
		["Irak", "irak"],
		["Irak", "ırak"],
		["Özbekistan", "ozbek"],
	])("finds %s by %s", (name, typed) => {
		expect(countryScore(name, typed)).toBe(1);
	});

	it("puts a name's start before its middle", () => {
		expect(countryScore("Güney Kore", "kore")).toBe(0.5);
		expect(countryScore("Kosova", "kore")).toBe(0);
	});
});
