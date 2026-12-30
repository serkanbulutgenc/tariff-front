import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { BtbPanel } from "#/components/btb-panel";
import { Calculator } from "#/components/calculator";
import { CountryPicker } from "#/components/country-picker";
import { FavoriteButton } from "#/components/favorite-button";
import { ItemDescription, ItemFacts } from "#/components/item-fields";
import { ListButton } from "#/components/list-button";
import { YaziSection } from "#/components/public-yazi";
import { type Membership, RatesTable } from "#/components/rates-table";
import { RecordVisit } from "#/components/record-visit";
import { ChildList, TariffPage } from "#/components/tariff-page";
import {
	calculationQuery,
	countriesQuery,
	metaQuery,
	nodeQuery,
} from "#/lib/api/queries";
import { prefetchAtiflar, useAtiflar } from "#/lib/atif-query";
import {
	btbEnabledQuery,
	btbForCodeQuery,
	btbTabLabel,
	hasBtbTab,
} from "#/lib/btb";
import {
	type CalculatorSearch,
	calculableGroups,
	calculationRequest,
	groupPlan,
	parseCalculatorSearch,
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
import { chosenCountry, parseUlkeSearch } from "#/lib/ulke";

export const Route = createFileRoute("/tarife/$kod")({
	validateSearch: (search: Record<string, unknown>) => ({
		...parseCalculatorSearch(search),
		...parseUlkeSearch(search),
	}),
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
	// Choosing an Ülke is no reason to load again.
	loaderDeps: ({ search: { ulke: _, ...calculation } }) => calculation,
	loader: async ({ context, params, deps, location }) => {
		const node = await context.queryClient.ensureQueryData(
			nodeQuery(params.kod),
		);
		// The links in the Açıklama come with the server render.
		await prefetchAtiflar(context.queryClient, node.description);
		// The Ülke names come with the server render, for a shared `?ulke=`. A
		// failure leaves the page without the picker.
		if (node.has_membership) {
			await context.queryClient.prefetchQuery(countriesQuery());
		}
		// The warning above the rates comes with them in the server render.
		if (node.rates) {
			const meta = await context.queryClient.ensureQueryData(metaQuery());
			// A shared link shows its result in the server render. Its Ülke is
			// read here, not in the deps: choosing one loads nothing again.
			const countries = node.has_membership
				? context.queryClient.getQueryData(countriesQuery().queryKey)
				: undefined;
			const { ulke } = parseUlkeSearch(location.search);
			const plan = groupPlan(node.rates, {
				membership: countries !== undefined,
				country: chosenCountry(countries ?? [], ulke)?.code,
				asked: deps.grup,
			});
			const request = calculationRequest(params.kod, deps, {
				group: plan.requestGroup,
				kdvRate: meta.default_kdv_rate,
			});
			if (calculableGroups(node.rates).length > 0 && request) {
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
		// The Açıklama and the rates, with their members, can be long, and the
		// query cache already carries them.
		const { description: _, rates: __, ...rest } = node;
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
	const { ulke, ...search } = Route.useSearch();
	const membership = useMembership(data.has_membership === true);
	const atiflar = useAtiflar(data.description);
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
			description={
				<ItemDescription
					source={data.description}
					atiflar={atiflar}
					self={{ code: data.code }}
				/>
			}
			listLabel={messages.tariff.children}
			noList={data.children.length === 0}
			rates={
				data.rates ? (
					<RatesPanel rates={data.rates} membership={membership} />
				) : undefined
			}
			calculator={
				data.rates ? (
					<CalculatorPanel
						code={data.code}
						rates={data.rates}
						search={search}
						membership={membership}
						country={ulke}
					/>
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
			initialTab={
				isCalculatorVariant(search) ? "calculation" : ulke ? "rates" : "detail"
			}
			after={
				<YaziSection heading={messages.yazilar.related} items={yazilar ?? []} />
			}
		>
			<ChildList rows={data.children} />
		</TariffPage>
	);
}

/** The Ülke picker and its choice, while the edition has membership. */
function useMembership(hasMembership: boolean): Membership | undefined {
	const { data: countries } = useQuery({
		...countriesQuery(),
		enabled: hasMembership,
	});
	const { ulke } = Route.useSearch();
	const navigate = Route.useNavigate();
	if (!hasMembership || !countries) return undefined;

	const chosen = chosenCountry(countries, ulke);
	return {
		countries,
		chosen,
		picker: (
			<CountryPicker
				countries={countries}
				chosen={chosen}
				onChange={(code) =>
					void navigate({
						// A group chosen for another Ülke goes with it.
						search: (previous) => ({
							...previous,
							ulke: code,
							grup: undefined,
						}),
						hash: true,
						replace: true,
						resetScroll: false,
					})
				}
			/>
		),
	};
}

function RatesPanel({
	rates,
	membership,
}: {
	rates: Rate[];
	membership?: Membership;
}) {
	const { data } = useSuspenseQuery(metaQuery());
	return (
		<RatesTable
			rates={rates}
			disclaimer={data.disclaimer}
			membership={membership}
		/>
	);
}

function CalculatorPanel({
	code,
	rates,
	search,
	membership,
	country,
}: {
	code: string;
	rates: Rate[];
	search: CalculatorSearch;
	membership?: Membership;
	country?: string;
}) {
	const { data } = useSuspenseQuery(metaQuery());
	return (
		<Calculator
			code={code}
			rates={rates}
			meta={data}
			search={search}
			membership={membership}
			country={country}
		/>
	);
}
