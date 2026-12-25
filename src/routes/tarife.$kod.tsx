import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { BtbPanel } from "#/components/btb-panel";
import { Calculator } from "#/components/calculator";
import { FavoriteButton } from "#/components/favorite-button";
import { ItemDescription, ItemFacts } from "#/components/item-fields";
import { ListButton } from "#/components/list-button";
import { YaziSection } from "#/components/public-yazi";
import { RatesTable } from "#/components/rates-table";
import { RecordVisit } from "#/components/record-visit";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { calculationQuery, metaQuery, nodeQuery } from "#/lib/api/queries";
import {
	btbEnabledQuery,
	btbForCodeQuery,
	btbTabLabel,
	hasBtbTab,
} from "#/lib/btb";
import {
	calculableGroups,
	calculationRequest,
	parseCalculatorSearch,
	selectedGroup,
} from "#/lib/calculator";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { publicYaziForCodeQuery, yaziEnabledQuery } from "#/lib/public-yazi";
import type { Rate } from "#/lib/rates";
import {
	canonicalUrl,
	isCalculatorVariant,
	nodeDescription,
	nodeTitle,
	pageHead,
} from "#/lib/seo";
import { breadcrumbOf, fullDefinition, normalizeCode } from "#/lib/tariff";

export const Route = createFileRoute("/tarife/$kod")({
	validateSearch: parseCalculatorSearch,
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
	loaderDeps: ({ search }) => search,
	loader: async ({ context, params, deps }) => {
		const node = await context.queryClient.ensureQueryData(
			nodeQuery(params.kod),
		);
		// The warning above the rates comes with them in the server render.
		if (node.rates) {
			const meta = await context.queryClient.ensureQueryData(metaQuery());
			// A shared link shows its result in the server render.
			const offered = calculableGroups(node.rates);
			const request = calculationRequest(params.kod, deps, {
				group: selectedGroup(offered, undefined),
				kdvRate: meta.default_kdv_rate,
			});
			if (offered.length > 0 && request) {
				await context.queryClient.ensureQueryData(calculationQuery(request));
			}
		}
		// The Yazılar linked to the Kod come with the server render.
		if (await context.queryClient.ensureQueryData(yaziEnabledQuery())) {
			await context.queryClient.ensureQueryData(
				publicYaziForCodeQuery(params.kod),
			);
		}
		// The BTBs of a GTİP come with it, so that the tab and its count are in
		// the first paint. This never throws: a failure is a result.
		if (
			node.rates &&
			(await context.queryClient.ensureQueryData(btbEnabledQuery()))
		) {
			await context.queryClient.ensureQueryData(btbForCodeQuery(params.kod));
		}
		const origin = await context.queryClient.ensureQueryData(siteOriginQuery());
		// The Açıklama can be long, and the query cache already carries it.
		const { description: _, ...rest } = node;
		return { ...rest, origin };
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
	const search = Route.useSearch();
	const { data: enabled } = useQuery(yaziEnabledQuery());
	const { data: yazilar } = useQuery({
		...publicYaziForCodeQuery(kod),
		enabled: enabled === true,
	});

	const { data: btbEnabled } = useQuery(btbEnabledQuery());
	const { data: btb } = useQuery({
		...btbForCodeQuery(kod),
		enabled: btbEnabled === true && Boolean(data.rates),
	});

	return (
		<TariffPage
			edition={data.edition}
			crumbs={breadcrumbOf(data.ancestors)}
			code={data.code}
			name={data.name}
			actions={
				<>
					<RecordVisit code={data.code} name={data.name} />
					<div className="flex flex-wrap items-start gap-2">
						<FavoriteButton code={data.code} />
						<ListButton code={data.code} />
					</div>
				</>
			}
			definition={fullDefinition(data.ancestors, data.name)}
			facts={<ItemFacts unit={data.unit} legalLimit={data.legal_limit} />}
			description={<ItemDescription source={data.description} />}
			listLabel={messages.tariff.children}
			noList={data.children.length === 0}
			rates={data.rates ? <RatesPanel rates={data.rates} /> : undefined}
			calculator={
				data.rates ? (
					<CalculatorPanel code={data.code} rates={data.rates} />
				) : undefined
			}
			btb={
				data.rates && hasBtbTab(btb)
					? {
							label: btbTabLabel(btb, messages.btb.tab),
							content: <BtbPanel result={btb} />,
						}
					: undefined
			}
			initialTab={isCalculatorVariant(search) ? "calculation" : "detail"}
			after={
				<YaziSection heading={messages.yazilar.related} items={yazilar ?? []} />
			}
		>
			<ChildList rows={data.children} />
		</TariffPage>
	);
}

function RatesPanel({ rates }: { rates: Rate[] }) {
	const { data } = useSuspenseQuery(metaQuery());
	return <RatesTable rates={rates} disclaimer={data.disclaimer} />;
}

function CalculatorPanel({ code, rates }: { code: string; rates: Rate[] }) {
	const { data } = useSuspenseQuery(metaQuery());
	const search = Route.useSearch();
	return <Calculator code={code} rates={rates} meta={data} search={search} />;
}
