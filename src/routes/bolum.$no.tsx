import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { sectionQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead, sectionTitle } from "#/lib/seo";
import { parseSectionNo } from "#/lib/tariff";

export const Route = createFileRoute("/bolum/$no")({
	loader: async ({ context, params }) => {
		const no = parseSectionNo(params.no);
		if (no === null) throw notFound();
		const section = await context.queryClient.ensureQueryData(sectionQuery(no));
		const origin = await context.queryClient.ensureQueryData(siteOriginQuery());
		return { ...section, origin };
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

	return (
		<TariffPage
			edition={data.edition}
			crumbs={[]}
			name={`${messages.tariff.section} ${data.no}: ${data.name}`}
			listLabel={messages.tariff.children}
		>
			<ChildList rows={data.children} />
		</TariffPage>
	);
}
