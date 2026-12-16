import { messages } from "./messages";
import { type Ancestor, breadcrumbOf, formatCode, plainName } from "./tariff";

const title = (label: string, name: string, edition: number) =>
	`${label} – ${plainName(name)} | ${messages.seo.titleSuffix} ${edition}`;

export function nodeTitle(node: {
	code: string;
	name: string;
	edition: number;
}): string {
	return title(formatCode(node.code), node.name, node.edition);
}

export function sectionTitle(section: {
	no: number;
	name: string;
	edition: number;
}): string {
	const label = `${messages.tariff.section} ${section.no}`;
	return title(label, section.name, section.edition);
}

/** The Hakkında page belongs to no edition, so it has no year. */
export function aboutTitle(): string {
	return `${messages.about.heading} | ${messages.app.title}`;
}

export function searchTitle(): string {
	return `${messages.search.heading} | ${messages.app.title}`;
}

/** The breadcrumb's names and then the node's own. */
export function nodeDescription(ancestors: Ancestor[], name: string): string {
	return [...breadcrumbOf(ancestors).map((crumb) => crumb.name), name]
		.map(plainName)
		.join(" › ");
}

/**
 * The site's one public origin, from the server's SITE_HOSTS: its first name,
 * over HTTPS unless it carries a scheme. Null if that names no host.
 */
export function publicOrigin(siteHosts: string | undefined): string | null {
	const first = siteHosts?.split(",")[0].trim();
	if (!first) return null;
	const url = first.includes("://") ? first : `https://${first}`;
	return URL.canParse(url) ? new URL(url).origin : null;
}

/** The absolute URL of a page without its query. */
export function canonicalUrl(
	origin: string | null,
	path: string,
): string | undefined {
	if (origin === null) return undefined;
	// Joined as text: `new URL("//host", origin)` would leave the origin.
	return new URL(origin + path.split(/[?#]/)[0]).href;
}

// The calculator keeps its state in these (#16: ?grup=&cif=&kdv=&igv=).
const CALCULATOR_PARAMS = ["grup", "cif", "kdv", "igv"];

/** Whether a URL's query is a calculator state, which is not to be indexed. */
export function isCalculatorVariant(search: object): boolean {
	const values: Record<string, unknown> = { ...search };
	return CALCULATOR_PARAMS.some((param) => values[param] !== undefined);
}

/** A route's `head`. `noindex` keeps the page out of search engines. */
export function pageHead({
	title,
	description,
	canonical,
	noindex,
}: {
	title?: string;
	description?: string;
	canonical?: string;
	noindex?: boolean;
}) {
	return {
		meta: [
			...(title ? [{ title }] : []),
			...(description ? [{ name: "description", content: description }] : []),
			...(noindex ? [{ name: "robots", content: "noindex" }] : []),
		],
		links: canonical ? [{ rel: "canonical", href: canonical }] : [],
	};
}
