import { describe, expect, it } from "vitest";
import {
	aboutTitle,
	canonicalUrl,
	isCalculatorVariant,
	nodeDescription,
	nodeTitle,
	pageHead,
	publicOrigin,
	searchTitle,
	sectionTitle,
} from "./seo";
import type { Ancestor } from "./tariff";

const ancestor = (
	kind: Ancestor["kind"],
	name: string,
	rest: Partial<Ancestor> = {},
): Ancestor => ({ kind, name, no: null, code: null, level: null, ...rest });

describe("titles", () => {
	it.each([
		["01", "Canlı hayvanlar", "01 – Canlı hayvanlar | GTİP 2026"],
		["0101", "Canlı atlar:", "01.01 – Canlı atlar | GTİP 2026"],
		["010129100000", "Diğerleri", "0101.29.10.00.00 – Diğerleri | GTİP 2026"],
	])("titles %s", (code, name, expected) => {
		expect(nodeTitle({ code, name, edition: 2026 })).toBe(expected);
	});

	it("titles a section by its Bölüm No", () => {
		expect(sectionTitle({ no: 10, name: "Kâğıt hamuru", edition: 2027 })).toBe(
			"Bölüm 10 – Kâğıt hamuru | GTİP 2027",
		);
	});
});

describe("aboutTitle", () => {
	it("names the site, as the page belongs to no edition", () => {
		expect(aboutTitle()).toBe("Hakkında | GTİP Tarife Bilgi");
	});
});

describe("nodeDescription", () => {
	it("chains the breadcrumb and the name, without grouping rows", () => {
		const ancestors = [
			ancestor("section", "Canlı hayvanlar ve ürünler", { no: 1 }),
			ancestor("node", "Canlı hayvanlar", { code: "01" }),
			ancestor("node", "Canlı atlar, eşekler:", { code: "0101" }),
			ancestor("grouping", "Atlar:"),
		];

		expect(nodeDescription(ancestors, "Damızlıklar")).toBe(
			"Canlı hayvanlar ve ürünler › Canlı hayvanlar › Canlı atlar, eşekler › Damızlıklar",
		);
	});
});

describe("publicOrigin", () => {
	it.each([
		["gtip.info", "https://gtip.info"],
		["gtip.info,tariff.sbulutgenc.site", "https://gtip.info"],
		[" GTIP.info , www.gtip.info", "https://gtip.info"],
		// The local stack serves plain HTTP on a port, so it says so.
		["http://localhost:8080", "http://localhost:8080"],
	])("takes the first of %j", (siteHosts, expected) => {
		expect(publicOrigin(siteHosts)).toBe(expected);
	});

	it.each([
		undefined,
		"",
		" ",
		",gtip.info",
		"not a host",
	])("has none for %j", (siteHosts) => {
		expect(publicOrigin(siteHosts)).toBeNull();
	});
});

describe("canonicalUrl", () => {
	it.each([
		["/tarife/01", "https://gtip.info/tarife/01"],
		["/tarife/01?cif=100&grup=DU", "https://gtip.info/tarife/01"],
		["/ara?q=at#x", "https://gtip.info/ara"],
		["/", "https://gtip.info/"],
	])("drops the query of %s", (path, expected) => {
		expect(canonicalUrl("https://gtip.info", path)).toBe(expected);
	});

	it("is left out without a public origin", () => {
		expect(canonicalUrl(null, "/tarife/01")).toBeUndefined();
	});

	it("stays on the origin for a path that looks like another host", () => {
		expect(canonicalUrl("https://gtip.info", "//evil.test/x")).toBe(
			"https://gtip.info//evil.test/x",
		);
	});
});

describe("isCalculatorVariant", () => {
	it.each(["grup", "cif", "kdv", "igv"])("is true with %s", (key) => {
		expect(isCalculatorVariant({ [key]: "1" })).toBe(true);
	});

	it("is false without calculator parameters", () => {
		expect(isCalculatorVariant({})).toBe(false);
		expect(isCalculatorVariant({ utm_source: "x" })).toBe(false);
		// A route that validates its search has every key, set or not.
		expect(isCalculatorVariant({ grup: undefined, cif: undefined })).toBe(
			false,
		);
	});
});

describe("pageHead", () => {
	const page = {
		title: "Başlık",
		description: "Açıklama",
		canonical: "https://gtip.info/tarife/01",
	};

	it("gives the title, description and canonical", () => {
		expect(pageHead(page)).toEqual({
			meta: [{ title: "Başlık" }, { name: "description", content: "Açıklama" }],
			links: [{ rel: "canonical", href: "https://gtip.info/tarife/01" }],
		});
	});

	it("keeps a page out of search engines", () => {
		expect(pageHead({ noindex: true }).meta).toEqual([
			{ name: "robots", content: "noindex" },
		]);
		expect(pageHead({ noindex: false }).meta).toEqual([]);
	});
});

describe("searchTitle", () => {
	it("names the page and the site, without a year", () => {
		expect(searchTitle()).toBe("Arama | GTİP Tarife Bilgi");
	});
});
