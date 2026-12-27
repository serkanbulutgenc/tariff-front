import { describe, expect, it } from "vitest";
import { formatPercent, hasEmy, type Rate } from "./rates";

const rate = (rest: Partial<Rate> = {}): Rate => ({
	group: { code: "DU", name: "Diğer Ülkeler", description: "" },
	calculable: true,
	rate: "10",
	raw: null,
	emy_rate: null,
	members: [],
	...rest,
});

describe("formatPercent", () => {
	it.each([
		["0", "%0"],
		["10", "%10"],
		["12.5", "%12,5"],
		["0.125", "%0,125"],
		["100", "%100"],
	])("writes %s as %s", (value, expected) => {
		expect(formatPercent(value)).toBe(expected);
	});
});

describe("hasEmy", () => {
	it("is true only if some group has an EMY", () => {
		expect(hasEmy([rate(), rate()])).toBe(false);
		expect(hasEmy([rate(), rate({ emy_rate: "0" })])).toBe(true);
	});
});
