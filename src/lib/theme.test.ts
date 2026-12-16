import { describe, expect, it } from "vitest";
import { parseTheme, themeCookie, themeFromCookies } from "./theme";

describe("parseTheme", () => {
	it.each(["light", "dark"])("accepts %s", (value) => {
		expect(parseTheme(value)).toBe(value);
	});

	it.each([
		undefined,
		"",
		"system",
		"Dark",
		"<script>",
	])("follows the system for %s", (value) => {
		expect(parseTheme(value)).toBeNull();
	});
});

describe("themeFromCookies", () => {
	it("reads the theme cookie among others", () => {
		expect(themeFromCookies("a=1; theme=dark; b=2")).toBe("dark");
	});

	it("ignores cookies whose names only end in theme", () => {
		expect(themeFromCookies("admin_theme=dark")).toBeNull();
	});

	it("follows the system without a cookie", () => {
		expect(themeFromCookies("")).toBeNull();
	});
});

describe("themeCookie", () => {
	it("keeps a choice for a year, for the whole site", () => {
		expect(themeCookie("dark")).toBe(
			"theme=dark; Path=/; Max-Age=31536000; SameSite=Lax",
		);
	});

	it("removes the cookie to follow the system again", () => {
		expect(themeCookie(null)).toBe("theme=; Path=/; Max-Age=0; SameSite=Lax");
	});
});
