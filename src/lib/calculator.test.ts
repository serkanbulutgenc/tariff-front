import { describe, expect, it } from "vitest";
import {
	calculableGroups,
	calculationRequest,
	decimalText,
	formatAmount,
	parseCalculatorSearch,
	selectedGroup,
} from "./calculator";
import type { Rate } from "./rates";

const rate = (code: string, calculable: boolean): Rate => ({
	group: { code, name: code, description: "" },
	calculable,
	rate: calculable ? "10" : null,
	raw: calculable ? null : "30 (1)",
	emy_rate: null,
	members: [],
});

const defaults = { group: "DU", kdvRate: "20" };

describe("parseCalculatorSearch", () => {
	it("keeps the four parameters as typed, and nothing else", () => {
		expect(
			parseCalculatorSearch({
				grup: "AB",
				cif: "1.000,50",
				kdv: "10",
				igv: "",
				utm: "x",
			}),
		).toEqual({ grup: "AB", cif: "1.000,50", kdv: "10", igv: "" });
	});

	it("is empty without them", () => {
		expect(parseCalculatorSearch({})).toEqual({});
	});

	it("bounds the length of a value", () => {
		expect(parseCalculatorSearch({ cif: "1".repeat(500) }).cif).toHaveLength(
			30,
		);
	});
});

describe("decimalText", () => {
	it.each([
		["1000", "1000"],
		["1000,50", "1000.50"],
		["1.000,50", "1000.50"],
		["1.000.000", "1000000"],
		["1.500", "1500"],
		["1000.50", "1000.50"],
		[" 1 000 ", "1000"],
		["abc", "abc"],
		["1,000.50", "1,000.50"],
		["", ""],
	])("reads %j as %j", (typed, expected) => {
		expect(decimalText(typed)).toBe(expected);
	});
});

describe("formatAmount", () => {
	it.each([
		["0.05", "0,05 TL"],
		["1320.00", "1.320,00 TL"],
		["1234567890123.45", "1.234.567.890.123,45 TL"],
	])("writes %s as %s", (amount, expected) => {
		expect(formatAmount(amount)).toBe(expected);
	});
});

describe("groups", () => {
	it("offers only the calculable ones", () => {
		const rates = [rate("DU", true), rate("AB", false), rate("EAGU", true)];

		expect(calculableGroups(rates).map((group) => group.code)).toEqual([
			"DU",
			"EAGU",
		]);
	});

	it("selects the asked group, else DU, else the first offered", () => {
		const offered = calculableGroups([rate("AB", true), rate("DU", true)]);

		expect(selectedGroup(offered, "AB")).toBe("AB");
		expect(selectedGroup(offered, undefined)).toBe("DU");
		expect(selectedGroup(offered, "XX")).toBe("DU");
		expect(selectedGroup([offered[0]], undefined)).toBe("AB");
	});
});

describe("calculationRequest", () => {
	it("is null until a CIF value was submitted", () => {
		expect(calculationRequest("010121000000", {}, defaults)).toBeNull();
		expect(
			calculationRequest("010121000000", { grup: "AB" }, defaults),
		).toBeNull();
	});

	it("fills the defaults and reads Turkish numbers", () => {
		expect(
			calculationRequest("010121000000", { cif: "1.000,50" }, defaults),
		).toEqual({
			code: "010121000000",
			group: "DU",
			cif: "1000.50",
			kdv_rate: "20",
			igv_rate: "0",
		});
	});

	it("passes on the choices, valid or not, for the API to judge", () => {
		expect(
			calculationRequest(
				"010121000000",
				{ grup: "XX", cif: "", kdv: "18", igv: "2,5" },
				defaults,
			),
		).toEqual({
			code: "010121000000",
			group: "XX",
			cif: "",
			kdv_rate: "18",
			igv_rate: "2.5",
		});
	});
});
