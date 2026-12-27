import {
	type QueryClient,
	useQuery,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Calculator, Percent, Search } from "lucide-react";
import { pageClass, Sheet, Stamp } from "#/components/box";
import { Suggestions } from "#/components/suggestions";
import { sectionsQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import {
	formatDate,
	LATEST,
	type PublicYaziSummary,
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
		pageHead({
			title: `${messages.home.lead} | ${messages.app.title}`,
			description: messages.home.intro,
			canonical: canonicalUrl(loaderData ?? null, "/"),
		}),
	component: Home,
});

/**
 * The latest Yazılar for the landing page: none while the switch is off, and
 * none if the list cannot be had, which must not take the page down.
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
	const home = messages.home;
	const steps = [
		{
			Icon: Search,
			term: home.steps.find,
			text: home.steps.findText,
			copy: "blue",
		},
		{
			Icon: Percent,
			term: home.steps.read,
			text: home.steps.readText,
			copy: "blue",
		},
		{
			Icon: Calculator,
			term: home.steps.calculate,
			text: home.steps.calculateText,
			copy: "green",
		},
	];

	return (
		<main className={pageClass}>
			<div className="min-w-0 space-y-6">
				{/* The opening sheet: the promise, the search, then what it gives. */}
				<header className="rounded-lg border border-border bg-copy-blue p-4 sm:p-8">
					<div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 sm:flex-nowrap">
						<h1 className="min-w-0 text-3xl font-extrabold text-balance sm:text-4xl">
							{home.lead}
						</h1>
						<Stamp />
					</div>
					<p className="mt-3 text-muted-foreground">{home.intro}</p>
					<div className="mt-6">
						<Suggestions label={home.searchLabel} />
					</div>
					<p className="mt-4 text-sm text-muted-foreground">
						{data === null ? (
							home.notPublished
						) : (
							<>
								{messages.tariff.edition}: {data.edition}
							</>
						)}
					</p>
				</header>

				{/* What the tool does: three sheets, tinted by their job. */}
				<ol
					aria-label={home.stepsLabel}
					className="grid gap-4 md:grid-cols-3 md:gap-6"
				>
					{steps.map(({ Icon, term, text, copy }) => (
						<li key={term} className="sheet" data-copy={copy}>
							<div className="sheet-label py-3">
								<h2 className="text-base font-extrabold tracking-normal normal-case">
									{term}
								</h2>
								<Icon aria-hidden="true" className="size-6 shrink-0" />
							</div>
							<p className="p-4 sm:p-5">{text}</p>
						</li>
					))}
				</ol>

				{latest && latest.results.length > 0 && (
					<Sheet
						id="yazilar-bolumu"
						label={messages.yazilar.latest}
						copy="pink"
						bodyClassName="p-0 sm:p-0"
						aside={
							<Link
								to="/yazilar"
								search={{}}
								className="-my-1 py-1 text-xs font-semibold normal-case underline"
							>
								{messages.yazilar.all}
							</Link>
						}
					>
						<ul
							aria-label={messages.yazilar.latest}
							className="divide-y divide-border"
						>
							{latest.results.map((item) => (
								<YaziRow key={item.slug} item={item} />
							))}
						</ul>
					</Sheet>
				)}

				{data !== null && (
					<Sheet id="browse-heading" label={home.browse}>
						<div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
							<p>
								{home.browseText}{" "}
								<span className="tab-nums text-muted-foreground">
									{data.sections.length} {home.sectionCount}
								</span>
							</p>
							<Link
								to="/tarife"
								className="inline-flex items-center gap-2 font-semibold underline decoration-input underline-offset-4 hover:decoration-current"
							>
								{home.browseLink}
								<ArrowRight aria-hidden="true" className="size-4" />
							</Link>
						</div>
					</Sheet>
				)}
			</div>
		</main>
	);
}

/** One Yazı as a ruled row, its date in the margin; the whole row is the link. */
function YaziRow({ item }: { item: PublicYaziSummary }) {
	return (
		<li className="relative grid gap-x-6 gap-y-1 px-4 py-4 last:rounded-b-lg hover:bg-copy-pink sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:px-5">
			<h3 className="text-lg font-semibold text-balance">
				<Link
					to="/yazilar/$slug"
					params={{ slug: item.slug }}
					className="underline decoration-input underline-offset-4 outline-none after:absolute after:inset-0 hover:decoration-current focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-ring/50"
				>
					{item.title}
				</Link>
			</h3>
			<p className="tab-nums text-sm text-muted-foreground">
				<time dateTime={item.published_at}>
					{formatDate(item.published_at)}
				</time>
			</p>
			{item.summary && (
				<p className="line-clamp-2 text-pretty sm:col-span-2">{item.summary}</p>
			)}
		</li>
	);
}
