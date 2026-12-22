import {
	type QueryClient,
	useQuery,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { YaziSection } from "#/components/public-yazi";
import { TariffPage } from "#/components/tariff-page";
import { sectionsQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import {
	LATEST,
	publicYaziListQuery,
	yaziEnabledQuery,
} from "#/lib/public-yazi";
import { canonicalUrl, pageHead } from "#/lib/seo";

export const Route = createFileRoute("/")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(sectionsQuery());
		await latestYazilar(context.queryClient);
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData }) =>
		pageHead({ canonical: canonicalUrl(loaderData ?? null, "/") }),
	component: Home,
});

/**
 * The latest Yazılar for the home page: none while the switch is off, and none
 * if the list cannot be had, which must not take the tariff's home page down.
 */
async function latestYazilar(queryClient: QueryClient) {
	if (!(await queryClient.ensureQueryData(yaziEnabledQuery()))) return;
	await queryClient
		.ensureQueryData(publicYaziListQuery(1, LATEST))
		.catch(() => undefined);
}

function Home() {
	const { data } = useSuspenseQuery(sectionsQuery());
	const { data: enabled } = useQuery(yaziEnabledQuery());
	const { data: latest } = useQuery({
		...publicYaziListQuery(1, LATEST),
		enabled: enabled === true,
	});

	if (data === null) {
		return (
			<main className="mx-auto w-full max-w-6xl px-4 py-6 sm:p-8">
				<h1 className="text-2xl font-bold">{messages.home.heading}</h1>
				<p className="mt-4">{messages.home.notPublished}</p>
			</main>
		);
	}

	return (
		<TariffPage
			edition={data.edition}
			name={messages.home.heading}
			listLabel={messages.home.sections}
			after={
				<YaziSection
					heading={messages.yazilar.latest}
					items={latest?.results ?? []}
					showAll
				/>
			}
		>
			<ul className="space-y-2">
				{data.sections.map((section) => (
					<li key={section.no}>
						<Link
							to="/bolum/$no"
							params={{ no: String(section.no) }}
							className="underline"
						>
							{messages.tariff.section} {section.no}: {section.name}
						</Link>
					</li>
				))}
			</ul>
		</TariffPage>
	);
}
