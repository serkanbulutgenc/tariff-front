/** The URL limit of one sitemap file; also the page size asked of the API. */
export const SITEMAP_PAGE_SIZE = 5000;

/**
 * The files of the sitemap index, for a number of coded nodes. The Yazılar have
 * a file only while they are shown.
 */
export function sitemapFiles(nodeCount: number, yazilar = false): string[] {
	const pages = Math.ceil(nodeCount / SITEMAP_PAGE_SIZE);
	return [
		"pages.xml",
		...(yazilar ? ["yazilar.xml"] : []),
		...Array.from({ length: pages }, (_, i) => `nodes-${i + 1}.xml`),
	];
}

export function parseSitemapFile(
	file: string,
):
	| { kind: "pages" }
	| { kind: "yazilar" }
	| { kind: "nodes"; page: number }
	| null {
	if (file === "pages.xml") return { kind: "pages" };
	if (file === "yazilar.xml") return { kind: "yazilar" };
	const page = /^nodes-([1-9]\d*)\.xml$/.exec(file)?.[1];
	return page ? { kind: "nodes", page: Number(page) } : null;
}

/** The pages of `pages.xml`: all but the coded nodes, which have their own. */
export function pageUrls(origin: string, sections: { no: number }[]): string[] {
	return [
		`${origin}/`,
		`${origin}/hakkinda`,
		...sections.map((section) => `${origin}/bolum/${section.no}`),
	];
}

/** `yazilar.xml`: the Yazı list and every published Yazı. */
export function yaziUrls(origin: string, slugs: string[]): string[] {
	return [
		`${origin}/yazilar`,
		...slugs.map((slug) => `${origin}/yazilar/${encodeURIComponent(slug)}`),
	];
}

const escapeXml = (text: string) =>
	text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function xmlDocument(root: string, entry: string, urls: string[]): string {
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		`<${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
		...urls.map((url) => `<${entry}><loc>${escapeXml(url)}</loc></${entry}>`),
		`</${root}>`,
		"",
	].join("\n");
}

export const sitemapIndex = (urls: string[]) =>
	xmlDocument("sitemapindex", "sitemap", urls);

export const urlSet = (urls: string[]) => xmlDocument("urlset", "url", urls);

export function robotsTxt(origin: string | null): string {
	const sitemap = origin === null ? "" : `Sitemap: ${origin}/sitemap.xml\n`;
	return `User-agent: *\nAllow: /\n${sitemap}`;
}
