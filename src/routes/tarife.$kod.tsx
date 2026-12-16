import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { RatesTable } from "#/components/rates-table";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { metaQuery, nodeQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import type { Rate } from "#/lib/rates";
import {
	canonicalUrl,
	isCalculatorVariant,
	nodeDescription,
	nodeTitle,
	pageHead,
} from "#/lib/seo";
import {
	breadcrumbOf,
	formatCode,
	fullDefinition,
	normalizeCode,
} from "#/lib/tariff";

export const Route = createFileRoute("/tarife/$kod")({
	beforeLoad: ({ params, search }) => {
		const kod = normalizeCode(params.kod);
		if (kod === null) throw notFound();
		if (kod !== params.kod) {
			throw redirect({
				to: "/tarife/$kod",
				params: { kod },
				search,
				statusCode: 301,
			});
		}
	},
	loader: async ({ context, params }) => {
		const node = await context.queryClient.ensureQueryData(
			nodeQuery(params.kod),
		);
		// The warning above the rates comes with them in the server render.
		if (node.rates) await context.queryClient.ensureQueryData(metaQuery());
		const origin = await context.queryClient.ensureQueryData(siteOriginQuery());
		return { ...node, origin };
	},
	head: ({ loaderData, match }) =>
		loaderData
			? pageHead({
					title: nodeTitle(loaderData),
					description: nodeDescription(loaderData.ancestors, loaderData.name),
					canonical: canonicalUrl(loaderData.origin, match.pathname),
					noindex: isCalculatorVariant(match.search),
				})
			: {},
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
