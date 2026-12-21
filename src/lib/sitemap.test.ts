import { describe, expect, it } from "vitest";
import {
	pageUrls,
	parseSitemapFile,
	robotsTxt,
	sitemapFiles,
	sitemapIndex,
	urlSet,
	yaziUrls,
} from "./sitemap";

describe("sitemapFiles", () => {
	it.each([
		[0, ["pages.xml"]],
		[1, ["pages.xml", "nodes-1.xml"]],
		[5000, ["pages.xml", "nodes-1.xml"]],
		[5001, ["pages.xml", "nodes-1.xml", "nodes-2.xml"]],
	])("splits %i nodes by 5,000", (count, expected) => {
		expect(sitemapFiles(count)).toEqual(expected);
	});
});

describe("the Yazılar in the sitemap", () => {
	it("lists their file only while they are shown", () => {
		expect(sitemapFiles(1, true)).toEqual([
			"pages.xml",
			"yazilar.xml",
			"nodes-1.xml",
		]);
		expect(sitemapFiles(1, false)).toEqual(["pages.xml", "nodes-1.xml"]);
	});

	it("reads the file's name", () => {
		expect(parseSitemapFile("yazilar.xml")).toEqual({ kind: "yazilar" });
	});

	it("holds the list and each Yazı", () => {
		expect(yaziUrls("https://x.test", ["a-b", "c"])).toEqual([
			"https://x.test/yazilar",
			"https://x.test/yazilar/a-b",
			"https://x.test/yazilar/c",
		]);
	});
});

describe("parseSitemapFile", () => {
	it("reads the names the index lists", () => {
		expect(parseSitemapFile("pages.xml")).toEqual({ kind: "pages" });
		expect(parseSitemapFile("nodes-12.xml")).toEqual({
			kind: "nodes",
			page: 12,
		});
	});

	it.each([
		"",
		"nodes-0.xml",
		"nodes-01.xml",
		"nodes-1",
		"other.xml",
	])("rejects %j", (file) => {
		expect(parseSitemapFile(file)).toBeNull();
	});
});

describe("XML", () => {
	it("lists the sitemaps of the index", () => {
		expect(sitemapIndex(["https://a.test/sitemaps/pages.xml"])).toBe(
			'<?xml version="1.0" encoding="UTF-8"?>\n' +
				'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
				"<sitemap><loc>https://a.test/sitemaps/pages.xml</loc></sitemap>\n" +
				"</sitemapindex>\n",
		);
	});

	it("lists and escapes URLs", () => {
		expect(urlSet(["https://a.test/x?a=1&b=<2>"])).toBe(
			'<?xml version="1.0" encoding="UTF-8"?>\n' +
				'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
				"<url><loc>https://a.test/x?a=1&amp;b=&lt;2&gt;</loc></url>\n" +
				"</urlset>\n",
		);
	});
});

describe("robotsTxt", () => {
	// A crawler has to fetch a page to see its noindex, so nothing is disallowed.
	it("allows everything and names the sitemap", () => {
		expect(robotsTxt("https://a.test")).toBe(
			"User-agent: *\nAllow: /\nSitemap: https://a.test/sitemap.xml\n",
		);
	});

	it("names no sitemap without a public origin", () => {
		expect(robotsTxt(null)).toBe("User-agent: *\nAllow: /\n");
	});
});

describe("pageUrls", () => {
	it("lists the home, about and section pages", () => {
		expect(pageUrls("https://gtip.info", [{ no: 1 }, { no: 10 }])).toEqual([
			"https://gtip.info/",
			"https://gtip.info/hakkinda",
			"https://gtip.info/bolum/1",
			"https://gtip.info/bolum/10",
		]);
	});
});
