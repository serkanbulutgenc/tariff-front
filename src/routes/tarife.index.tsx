import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TariffPage } from "#/components/tariff-page";
import { sectionsQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead } from "#/lib/seo";

export const Route = createFileRoute("/tarife/")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(sectionsQuery());
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData, match }) =>
		pageHead({
			title: `${messages.tarifeIndex.title} | ${messages.app.title}`,
			canonical: canonicalUrl(loaderData ?? null, match.pathname),
		}),
	component: TarifeIndex,
});

/**
 * The schedule gives section names in capitals, which is hard to read at this
 * length. Turkish-aware, so İ and I keep their dots.
 */
function sentenceCase(name: string): string {
	const lower = name.toLocaleLowerCase("tr");
	return lower.charAt(0).toLocaleUpperCase("tr") + lower.slice(1);
}

/** The 21 sections: where the tariff tree starts. */
function TarifeIndex() {
	const { data } = useSuspenseQuery(sectionsQuery());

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
		>
			<ul className="divide-y divide-border">
				{data.sections.map((section) => (
					<li key={section.no}>
						<Link
							to="/bolum/$no"
							params={{ no: String(section.no) }}
							className="-mx-2 grid gap-x-4 gap-y-0.5 rounded-md px-2 py-2.5 hover:bg-accent sm:grid-cols-[5.5rem_minmax(0,1fr)]"
						>
							<span className="text-xs font-bold tracking-[0.06em] text-muted-foreground uppercase sm:pt-1">
								{messages.tariff.section}{" "}
								<span className="tab-nums text-foreground">{section.no}</span>
							</span>
							<span className="font-semibold text-pretty">
								{sentenceCase(section.name)}
							</span>
						</Link>
					</li>
				))}
			</ul>
		</TariffPage>
	);
}
