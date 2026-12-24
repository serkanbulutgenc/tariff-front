import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { pageClass, Sheet } from "#/components/box";
import { SearchForm } from "#/components/search-form";
import { searchQuery } from "#/lib/api/queries";
import type { components } from "#/lib/api/schema.gen";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { pageCount, parseSearchParams } from "#/lib/search";
import { canonicalUrl, pageHead, searchTitle } from "#/lib/seo";
import { formatCode } from "#/lib/tariff";

export const Route = createFileRoute("/ara")({
	validateSearch: parseSearchParams,
	loaderDeps: ({ search }) => ({ q: search.q, page: search.sayfa ?? 1 }),
	loader: async ({ context, deps }) => {
		if (deps.q) {
			await context.queryClient.ensureQueryData(searchQuery(deps.q, deps.page));
		}
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	// Results are not for search engines, and are not in the sitemap.
	head: ({ loaderData }) =>
		pageHead({
			title: searchTitle(),
			canonical: canonicalUrl(loaderData ?? null, "/ara"),
			noindex: true,
		}),
	component: SearchPage,
});

function SearchPage() {
	const { q, sayfa = 1 } = Route.useSearch();

	return (
		<main className={pageClass}>
			<h1 className="text-3xl font-extrabold">{messages.search.heading}</h1>
			<div className="mt-4">
				<SearchForm defaultValue={q ?? ""} />
			</div>
			{q ? (
				<Results q={q} page={sayfa} />
			) : (
				<p className="mt-4">{messages.search.prompt}</p>
			)}
		</main>
	);
}

function Results({ q, page }: { q: string; page: number }) {
	const { data } = useSuspenseQuery(searchQuery(q, page));

	if (data === null) {
		return (
			<p className="mt-4" role="alert">
				{messages.search.unavailable}
			</p>
		);
	}
	if (data.count === 0) {
		return <p className="mt-4">{messages.search.noResults}</p>;
	}

	const pages = pageCount(data.count, data.page_size);
	return (
		<Sheet
			id="results-heading"
			label={messages.search.resultList}
			className="mt-4"
			aside={
				<span className="text-xs font-normal tracking-normal normal-case">
					{data.count} {messages.search.results}
					{data.results[0] &&
						` · ${messages.tariff.edition}: ${data.results[0].edition}`}
				</span>
			}
		>
			{data.similar && (
				<p className="mb-4 text-sm font-medium">{messages.search.similar}</p>
			)}
			<ul className="divide-y divide-border" aria-labelledby="results-heading">
				{data.results.map((result) => (
					<li
						key={`${result.level}-${result.code}`}
						className="py-3 first:pt-0 last:pb-0"
					>
						<Result result={result} />
					</li>
				))}
			</ul>
			{(pages > 1 || page > 1) && (
				<nav
					className="mt-8 flex items-center justify-between gap-4"
					aria-label={messages.search.pagination}
				>
					{page > 1 ? (
						<PageLink q={q} page={Math.min(page - 1, pages)}>
							{messages.search.previous}
						</PageLink>
					) : (
						<span />
					)}
					<span className="text-sm">
						{messages.search.page} {page} / {pages}
					</span>
					{page < pages ? (
						<PageLink q={q} page={page + 1}>
							{messages.search.next}
						</PageLink>
					) : (
						<span />
					)}
				</nav>
			)}
		</Sheet>
	);
}

/** A level badge, the Kod and name as the link, and the ancestor path. */
function Result({ result }: { result: components["schemas"]["SearchResult"] }) {
	const { code, level, name, path } = result;
	const label = (
		<>
			<span className="font-mono">{formatCode(code)}</span> {name}
		</>
	);

	return (
		<>
			<span className="mr-2 rounded-sm bg-copy-blue px-1.5 py-0.5 text-xs font-bold tracking-wide uppercase">
				{messages.search.levels[level]}
			</span>
			{level === "section" ? (
				<Link
					to="/bolum/$no"
					params={{ no: code }}
					className="underline decoration-input underline-offset-4 hover:decoration-current"
				>
					{label}
				</Link>
			) : (
				<Link
					to="/tarife/$kod"
					params={{ kod: code }}
					className="underline decoration-input underline-offset-4 hover:decoration-current"
				>
					{label}
				</Link>
			)}
			{path && <p className="mt-1 text-sm text-muted-foreground">{path}</p>}
		</>
	);
}

function PageLink({
	q,
	page,
	children,
}: {
	q: string;
	page: number;
	children: ReactNode;
}) {
	return (
		<Link
			to="/ara"
			search={{ q, sayfa: page > 1 ? page : undefined }}
			className="underline"
		>
			{children}
		</Link>
	);
}
