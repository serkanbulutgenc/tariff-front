import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { pageNarrowClass, Sheet } from "#/components/box";
import { YaziList } from "#/components/public-yazi";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { publicYaziListQuery, yaziEnabledQuery } from "#/lib/public-yazi";
import { canonicalUrl, pageHead } from "#/lib/seo";

/** `?page=` as a whole number from 1; anything else is the first page. */
function parsePage(search: Record<string, unknown>): { page?: number } {
	const page = Number(search.page);
	return Number.isSafeInteger(page) && page > 1 && page <= 100_000
		? { page }
		: {};
}

export const Route = createFileRoute("/yazilar/")({
	validateSearch: parsePage,
	loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
	loader: async ({ context, deps }) => {
		if (!(await context.queryClient.ensureQueryData(yaziEnabledQuery()))) {
			throw notFound();
		}
		const list = await context.queryClient.ensureQueryData(
			publicYaziListQuery(deps.page),
		);
		// A page past the end does not exist.
		if (deps.page > 1 && list.results.length === 0) throw notFound();
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData, match }) =>
		pageHead({
			title: `${messages.yazilar.heading} | ${messages.app.title}`,
			canonical: canonicalUrl(loaderData ?? null, match.pathname),
		}),
	component: YazilarPage,
});

function YazilarPage() {
	const { page = 1 } = Route.useSearch();
	const { data } = useSuspenseQuery(publicYaziListQuery(page));
	const last = Math.ceil(data.count / data.page_size);

	return (
		<main className={pageNarrowClass}>
			<h1 className="text-3xl font-extrabold">{messages.yazilar.heading}</h1>
			<Sheet
				id="yazilar-liste"
				label={messages.yazilar.heading}
				copy="pink"
				className="mt-6"
			>
				{data.results.length === 0 ? (
					<p>{messages.yazilar.empty}</p>
				) : (
					<YaziList items={data.results} label={messages.yazilar.heading} />
				)}
			</Sheet>
			{last > 1 && (
				<nav
					className="mt-8 flex items-center gap-4"
					aria-label={messages.yazilar.pagination}
				>
					{page > 1 && (
						<Link
							to="/yazilar"
							search={page > 2 ? { page: page - 1 } : {}}
							className="underline"
							rel="prev"
						>
							{messages.yazilar.previous}
						</Link>
					)}
					<span>
						{page} / {last}
					</span>
					{page < last && (
						<Link
							to="/yazilar"
							search={{ page: page + 1 }}
							className="underline"
							rel="next"
						>
							{messages.yazilar.next}
						</Link>
					)}
				</nav>
			)}
		</main>
	);
}
