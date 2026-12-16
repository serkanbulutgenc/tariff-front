import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { nodeQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { breadcrumbOf, formatCode, fullDefinition, isCode } from "#/lib/tariff";

export const Route = createFileRoute("/tarife/$kod")({
	loader: async ({ context, params }) => {
		if (!isCode(params.kod)) throw notFound();
		await context.queryClient.ensureQueryData(nodeQuery(params.kod));
	},
	component: NodePage,
});

function NodePage() {
	const { kod } = Route.useParams();
	const { data } = useSuspenseQuery(nodeQuery(kod));

	return (
		<TariffPage
			edition={data.edition}
			crumbs={breadcrumbOf(data.ancestors)}
			name={
				<>
					<span className="font-mono">{formatCode(data.code)}</span> {data.name}
				</>
			}
			definition={fullDefinition(data.ancestors, data.name)}
			listLabel={messages.tariff.children}
		>
			<ChildList rows={data.children} />
		</TariffPage>
	);
}
