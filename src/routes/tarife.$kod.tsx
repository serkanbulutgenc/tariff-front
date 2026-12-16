import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { RatesTable } from "#/components/rates-table";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { metaQuery, nodeQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import type { Rate } from "#/lib/rates";
import { breadcrumbOf, formatCode, fullDefinition, isCode } from "#/lib/tariff";

export const Route = createFileRoute("/tarife/$kod")({
	loader: async ({ context, params }) => {
		if (!isCode(params.kod)) throw notFound();
		const node = await context.queryClient.ensureQueryData(
			nodeQuery(params.kod),
		);
		// The warning above the rates comes with them in the server render.
		if (node.rates) await context.queryClient.ensureQueryData(metaQuery());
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
			after={data.rates && <GtipRates rates={data.rates} />}
		>
			<ChildList rows={data.children} />
		</TariffPage>
	);
}

function GtipRates({ rates }: { rates: Rate[] }) {
	const { data } = useSuspenseQuery(metaQuery());

	return <RatesTable rates={rates} disclaimer={data.disclaimer} />;
}
