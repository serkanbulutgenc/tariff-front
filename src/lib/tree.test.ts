import { describe, expect, it } from "vitest";
import type { Child } from "./tariff";
import {
	closeBranch,
	openBranch,
	parseOpenKeys,
	parseTreeSearch,
	sectionKey,
	sectionNoOf,
} from "./tree";

const node = (code: string): Child => ({
	kind: "node",
	name: code,
	code,
	level: "chapter",
	is_leaf: false,
	children: [],
});

const grouping = (children: Child[]): Child => ({
	kind: "grouping",
	name: "Diğerleri:",
	code: null,
	level: null,
	is_leaf: false,
	children,
});

describe("open keys", () => {
	it("tells Bölüm 10 apart from Fasıl 10", () => {
		expect(sectionKey(10)).toBe("b10");
		expect(sectionNoOf("b10")).toBe(10);
		expect(sectionNoOf("10")).toBeNull();
	});

	it("reads Bölüm and Kod keys from the URL text", () => {
		expect(parseOpenKeys("b1_01_0101_010129")).toEqual([
			"b1",
			"01",
			"0101",
			"010129",
		]);
	});

	it("drops what names no branch, and repeats", () => {
		expect(parseOpenKeys("b0_b100_x_1_012_01_01_../x")).toEqual(["01"]);
		expect(parseOpenKeys(undefined)).toEqual([]);
	});

	it("bounds how many branches a URL can open", () => {
		const many = Array.from({ length: 500 }, (_, i) =>
			String(i).padStart(4, "0"),
		).join("_");

		expect(parseOpenKeys(many)).toHaveLength(100);
	});

	it("writes the search params back in one form", () => {
		expect(parseTreeSearch({ acik: "b1_b1_junk_01" })).toEqual({
			acik: "b1_01",
		});
		expect(parseTreeSearch({ acik: "junk" })).toEqual({ acik: undefined });
		expect(parseTreeSearch({})).toEqual({ acik: undefined });
	});
});

describe("openBranch", () => {
	it("adds a branch beside the open ones", () => {
		expect(openBranch(undefined, "b1")).toBe("b1");
		expect(openBranch("b1", "b2")).toBe("b1_b2");
	});
});

describe("closeBranch", () => {
	it("closes everything under a Kod", () => {
		expect(closeBranch("b1_01_0101_010129_0102", "0101", [])).toBe(
			"b1_01_0102",
		);
	});

	it("closes everything under a Bölüm, grouping rows included", () => {
		const rows = [node("01"), grouping([node("03")])];

		expect(closeBranch("b1_01_0101_03_b2_06", "b1", rows)).toBe("b2_06");
	});

	it("leaves no parameter once nothing is open", () => {
		expect(closeBranch("b1", "b1", [])).toBeUndefined();
	});
});
