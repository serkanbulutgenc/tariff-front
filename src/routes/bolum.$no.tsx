import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ItemDescription } from "#/components/item-fields";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { sectionQuery } from "#/lib/api/queries";
import { prefetchAtiflar, useAtiflar } from "#/lib/atif-query";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead, sectionTitle } from "#/lib/seo";
import { parseSectionNo } from "#/lib/tariff";

export const Route = createFileRoute("/bolum/$no")({
	loader: async ({ context, params }) => {
		const no = parseSectionNo(params.no);
		if (no === null) throw notFound();
		const section = await context.queryClient.ensureQueryData(sectionQuery(no));
		// The links in the Açıklama come with the server render.
		await prefetchAtiflar(context.queryClient, section.description);
		const origin = await context.queryClient.ensureQueryData(siteOriginQuery());
		// The Açıklama can be long, and the query cache already carries it.
		const { description: _, ...rest } = section;
		return { ...rest, origin };
	},
	head: ({ loaderData }) =>
		loaderData
			? pageHead({
					title: sectionTitle(loaderData),
					description: `${messages.tariff.section} ${loaderData.no}: ${loaderData.name}`,
					// From the data, so that "/bolum/01" points at "/bolum/1".
					canonical: canonicalUrl(loaderData.origin, `/bolum/${loaderData.no}`),
				})
			: {},
	component: SectionPage,
});

function SectionPage() {
	const { no } = Route.useParams();
	const { data } = useSuspenseQuery(sectionQuery(Number(no)));
	const atiflar = useAtiflar(data.description);

	return (
		<TariffPage
			edition={data.edition}
			crumbs={[]}
			name={`${messages.tariff.section} ${data.no}: ${data.name}`}
			description={
				<ItemDescription
					source={data.description}
					atiflar={atiflar}
					self={{ section: data.no }}
				/>
			}
			listLabel={messages.tariff.children}
		>
			<ChildList rows={data.children} />
		</TariffPage>
	);
}
