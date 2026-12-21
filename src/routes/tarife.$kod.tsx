import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { Sheet } from "#/components/box";
import { Calculator } from "#/components/calculator";
import { RelatedPosts } from "#/components/post-card";
import { RatesTable } from "#/components/rates-table";
import { SavePanel } from "#/components/save-panel";
import { ChildList, TariffPage } from "#/components/tariff-page";
import { recordRecent } from "#/lib/api/member-queries";
import { calculationQuery, metaQuery, nodeQuery } from "#/lib/api/queries";
import { useAuth } from "#/lib/auth/store";
import {
	calculableGroups,
	calculationRequest,
	parseCalculatorSearch,
	selectedGroup,
} from "#/lib/calculator";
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

/** A signed-in Üye's visit goes to their "son bakılanlar". */
function useRecordVisit(code: string) {
	const { token, pending } = useAuth();
	const signedIn = token !== null && !pending;
	useEffect(() => {
		if (signedIn) void recordRecent(code).catch(() => undefined);
	}, [signedIn, code]);
}

function NodePage() {
	const { kod } = Route.useParams();
	const { data } = useSuspenseQuery(nodeQuery(kod));
	useRecordVisit(data.code);

	return (
		<TariffPage
			edition={data.edition}
			crumbs={breadcrumbOf(data.ancestors)}
			code={data.code}
			name={data.name}
			definition={fullDefinition(data.ancestors, data.name)}
			listLabel={messages.tariff.children}
			aside={
				<>
					<SavePanel code={data.code} />
					<Sheet
						id="related-heading"
						label={messages.posts.related}
						copy="pink"
					>
						<RelatedPosts code={data.code} />
					</Sheet>
				</>
			}
			after={data.rates && <Gtip code={data.code} rates={data.rates} />}
		>
			<ChildList rows={data.children} />
		</TariffPage>
	);
}

function Gtip({ code, rates }: { code: string; rates: Rate[] }) {
	const { data } = useSuspenseQuery(metaQuery());
	const search = Route.useSearch();

	return (
		<>
			<RatesTable rates={rates} disclaimer={data.disclaimer} />
			<Calculator code={code} rates={rates} meta={data} search={search} />
		</>
	);
}
