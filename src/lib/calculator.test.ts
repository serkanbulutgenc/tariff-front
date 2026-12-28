import { describe, expect, it } from "vitest";
import {
	calculableGroups,
	calculationRequest,
	decimalText,
	formatAmount,
	groupPlan,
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

	it("is null without a group", () => {
		expect(
			calculationRequest(
				"010121000000",
				{ cif: "1" },
				{ ...defaults, group: undefined },
			),
		).toBeNull();
	});

	it("passes on the choices, valid or not, for the API to judge", () => {
		expect(
			calculationRequest(
				"010121000000",
				{ cif: "", kdv: "18", igv: "2,5" },
				{ ...defaults, group: "XX" },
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

describe("groupPlan", () => {
	const row = (code: string, calculable = true, members: string[] = []) => ({
		...rate(code, calculable),
		members: members.map((country) => ({ country, note: null })),
	});
	const plan = (rates: Rate[], country?: string, asked?: string) => {
		const result = groupPlan(rates, { membership: true, country, asked });
		return {
			options: result.options.map((group) => group.code),
			group: result.group?.code,
			request: result.requestGroup,
			blocked: result.blocked,
		};
	};

	describe("with an Ülke", () => {
		it("selects its one calculable group, offering DU beside it", () => {
			const rates = [row("DU"), row("AB", true, ["DE"])];

			expect(plan(rates, "DE")).toEqual({
				options: ["AB", "DU"],
				group: "AB",
				request: "AB",
				blocked: false,
			});
			expect(plan(rates, "DE", "DU").group).toBe("DU");
		});

		it("needs no dropdown for one group without a DU rate", () => {
			expect(plan([row("AB", true, ["DE"])], "DE")).toEqual({
				options: [],
				group: "AB",
				request: "AB",
				blocked: false,
			});
		});

		it("leaves several calculable groups to the visitor", () => {
			const rates = [row("DU"), row("A", true, ["MY"]), row("B", true, ["MY"])];

			expect(plan(rates, "MY")).toEqual({
				options: ["A", "B", "DU"],
				group: undefined,
				request: undefined,
				blocked: false,
			});
			expect(plan(rates, "MY", "B").request).toBe("B");
		});

		it("never offers a group that cannot be calculated", () => {
			const rates = [row("DU"), row("A", false, ["MY"])];

			// No switch to DU by itself.
			expect(plan(rates, "MY")).toEqual({
				options: ["DU"],
				group: undefined,
				request: undefined,
				blocked: false,
			});
			expect(plan(rates, "MY", "A").request).toBeUndefined();
			expect(plan(rates, "MY", "DU").request).toBe("DU");
		});

		it("never offers a DU rate that cannot be calculated", () => {
			const rates = [row("DU", false), row("A", true, ["MY"])];

			expect(plan(rates, "MY")).toEqual({
				options: [],
				group: "A",
				request: "A",
				blocked: false,
			});
			expect(plan(rates, "MY", "DU").request).toBe("A");
		});

		it("uses DU when it is in no group", () => {
			expect(plan([row("DU"), row("AB", true, ["DE"])], "US", "AB")).toEqual({
				options: [],
				group: "DU",
				request: "DU",
				blocked: false,
			});
		});

		it.each([
			["a DU rate that cannot be calculated", [row("DU", false), row("AB")]],
			["no DU rate", [row("AB", true, ["DE"])]],
			[
				"only a group that cannot be calculated",
				[row("A", false, ["US"]), row("AB", true, ["DE"])],
			],
		])("calculates nothing with %s", (_, rates) => {
			expect(plan(rates, "US", "AB")).toEqual({
				options: [],
				group: undefined,
				request: undefined,
				blocked: true,
			});
		});
	});

	describe("without one", () => {
		const rates = [row("DU"), row("AB")];

		it("uses DU, with no dropdown", () => {
			expect(plan(rates)).toEqual({
				options: [],
				group: "DU",
				request: "DU",
				blocked: false,
			});
		});

		it("keeps the group of an old link", () => {
			const result = groupPlan(rates, { membership: true, asked: "AB" });

			expect(result.group?.code).toBe("AB");
			expect(result.requestGroup).toBe("AB");
			expect(result.keep).toBe("AB");
		});

		it("lets the API judge a group that is not offered", () => {
			const result = groupPlan(rates, { membership: true, asked: "XX" });

			expect(result.requestGroup).toBe("XX");
			expect(result.group).toBeUndefined();
			expect(result.keep).toBeUndefined();
		});

		it("keeps the dropdown without membership", () => {
			const result = groupPlan(rates, { membership: false, asked: "AB" });

			expect(result.options.map((group) => group.code)).toEqual(["DU", "AB"]);
			expect(result.group?.code).toBe("AB");
		});
	});
});
