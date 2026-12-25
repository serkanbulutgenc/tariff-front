import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import { TariffPage } from "#/components/tariff-page";
import { TariffTree } from "#/components/tariff-tree";
import { Button } from "#/components/ui/button";
import { nodeQuery, sectionQuery, sectionsQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead } from "#/lib/seo";
import {
	closeBranch,
	openBranch,
	parseOpenKeys,
	parseTreeSearch,
	sectionNoOf,
} from "#/lib/tree";

export const Route = createFileRoute("/tarife/")({
	validateSearch: parseTreeSearch,
	loaderDeps: ({ search }) => search,
	loader: async ({ context, deps }) => {
		await context.queryClient.ensureQueryData(sectionsQuery());
		// The server render comes with the open branches. In the browser each one
		// loads in its place, so that opening a row never waits for the loader.
		// prefetchQuery never throws: a failed branch says so where it is.
		if (import.meta.env.SSR) {
			await Promise.all(
				parseOpenKeys(deps.acik).map((key) => {
					const no = sectionNoOf(key);
					return no === null
						? context.queryClient.prefetchQuery(nodeQuery(key))
						: context.queryClient.prefetchQuery(sectionQuery(no));
				}),
			);
		}
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData }) =>
		pageHead({
			title: `${messages.tarifeIndex.title} | ${messages.app.title}`,
			// Without the open branches: every state is the same page.
			// Not the match's pathname, which has a trailing slash here.
			canonical: canonicalUrl(loaderData ?? null, "/tarife"),
		}),
	component: TarifeIndex,
});

/** The Tarife Ağacı, closed at its 21 sections until a visitor opens it. */
function TarifeIndex() {
	const { data } = useSuspenseQuery(sectionsQuery());
	const { acik } = Route.useSearch();
	const navigate = Route.useNavigate();
	const open = new Set(parseOpenKeys(acik));
	const tree = useRef<HTMLDivElement>(null);

	// Opening and closing add no history step: Back leaves the page.
	const show = (next: (acik: string | undefined) => string | undefined) =>
		navigate({
			search: (previous) => ({ acik: next(previous.acik) }),
			replace: true,
			resetScroll: false,
		});

	if (data === null) {
		return (
			<main className="mx-auto w-full max-w-6xl px-4 py-6 sm:p-8">
				<h1 className="text-2xl font-bold">{messages.tarifeIndex.heading}</h1>
				<p className="mt-4">{messages.home.notPublished}</p>
			</main>
		);
	}

	return (
		<TariffPage
			edition={data.edition}
			crumbs={[]}
			name={messages.tarifeIndex.heading}
			listLabel={messages.home.sections}
			actions={
				open.size > 0 && (
					<Button
						variant="outline"
						size="sm"
						onClick={() => {
							// This button goes away: keep the keyboard in the tree.
							tree.current?.querySelector("button")?.focus();
							show(() => undefined);
						}}
					>
						{messages.tarifeIndex.collapseAll}
					</Button>
				)
			}
		>
			<div ref={tree}>
				<TariffTree
					sections={data.sections}
					open={open}
					toggle={(key, rows) =>
						show((current) =>
							parseOpenKeys(current).includes(key)
								? closeBranch(current, key, rows)
								: openBranch(current, key),
						)
					}
				/>
			</div>
		</TariffPage>
	);
}
