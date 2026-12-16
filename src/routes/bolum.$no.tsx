import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { sectionQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { parseSectionNo } from "#/lib/tariff";

export const Route = createFileRoute("/bolum/$no")({
	loader: async ({ context, params }) => {
		const no = parseSectionNo(params.no);
		if (no === null) throw notFound();
		await context.queryClient.ensureQueryData(sectionQuery(no));
	},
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
