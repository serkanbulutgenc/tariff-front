import { describe, expect, it } from "vitest";
import {
	pageCount,
	parseQueryString,
	parseSearchParams,
	stringifyQueryString,
} from "./search";

describe("query strings", () => {
	it.each([
		"0101",
		"101",
		"010121000000",
		"1.5",
		"true",
		'"at"',
	])("keeps %s as the text that was typed", (q) => {
		const written = stringifyQueryString({ q });

		expect(parseQueryString(written)).toEqual({ q });
	});

	it("writes what a plain GET form sends", () => {
		expect(stringifyQueryString({ q: "canlı at", sayfa: 2 })).toBe(
			"?q=canl%C4%B1+at&sayfa=2",
		);
		expect(parseQueryString("?q=canl%C4%B1+at")).toEqual({ q: "canlı at" });
	});

	it("leaves out missing values", () => {
		expect(stringifyQueryString({ q: undefined })).toBe("");
	});
});

describe("parseSearchParams", () => {
	it("reads the query and the page", () => {
		expect(parseSearchParams({ q: "at", sayfa: "3" })).toEqual({
			q: "at",
			sayfa: 3,
		});
	});

	it.each([
		"1",
		"0",
		"-2",
		"1.5",
		"abc",
		"5001",
	])("treats page %s as the first", (sayfa) => {
		expect(parseSearchParams({ q: "at", sayfa }).sayfa).toBeUndefined();
	});

	it("drops an empty query", () => {
		expect(parseSearchParams({ q: "" }).q).toBeUndefined();
		expect(parseSearchParams({}).q).toBeUndefined();
	});

	it("cuts a query to the length the API takes", () => {
		expect(parseSearchParams({ q: "a".repeat(300) }).q).toHaveLength(200);
	});
});

describe("pageCount", () => {
	it.each([
		[0, 1],
		[20, 1],
		[21, 2],
		[41, 3],
		[500_000, 5000],
	])("has for %i results %i pages", (count, pages) => {
		expect(pageCount(count, 20)).toBe(pages);
	});
});
