import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Markdown } from "#/components/markdown/markdown";
import { Alert, AlertDescription } from "#/components/ui/alert";
import { prefetchAtiflar, useAtiflar } from "#/lib/atif-query";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import {
	formatDate,
	isWebUrl,
	kodCardQuery,
	loadKodCards,
	publicYaziQuery,
	yaziEnabledQuery,
} from "#/lib/public-yazi";
import { canonicalUrl, pageHead } from "#/lib/seo";
import { formatCode, plainName } from "#/lib/tariff";

export const Route = createFileRoute("/yazilar/$slug")({
	loader: async ({ context, params }) => {
		const { queryClient } = context;
		if (!(await queryClient.ensureQueryData(yaziEnabledQuery()))) {
			throw notFound();
		}
		const yazi = await queryClient.ensureQueryData(
			publicYaziQuery(params.slug),
		);
		// The Kod cards are drawn in the server render, so their data comes now.
		const kodCards = await loadKodCards(
			(code) => queryClient.ensureQueryData(kodCardQuery(code)),
			yazi.body,
		);
		await prefetchAtiflar(queryClient, yazi.body);
		const origin = await queryClient.ensureQueryData(siteOriginQuery());
		return { title: yazi.title, summary: yazi.summary, kodCards, origin };
	},
	head: ({ loaderData, match }) =>
		loaderData
			? pageHead({
					title: `${loaderData.title} | ${messages.app.title}`,
					description: loaderData.summary || undefined,
					canonical: canonicalUrl(loaderData.origin, match.pathname),
				})
			: {},
	component: YaziPage,
});

function YaziPage() {
	const { slug } = Route.useParams();
	const { kodCards } = Route.useLoaderData();
	const { data } = useSuspenseQuery(publicYaziQuery(slug));
	const atiflar = useAtiflar(data.body);

	return (
		<main className="mx-auto w-full max-w-6xl px-4 py-6 sm:p-8">
			<article>
				<h1 className="text-2xl font-bold">{data.title}</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					{messages.yazilar.published}:{" "}
					<time dateTime={data.published_at}>
						{formatDate(data.published_at)}
					</time>
					{data.updated_at && (
						<>
							{" · "}
							{messages.yazilar.updated}:{" "}
							<time dateTime={data.updated_at}>
								{formatDate(data.updated_at)}
							</time>
						</>
					)}
				</p>
				<Alert variant="warning" className="mt-4">
					<AlertDescription>{messages.yazilar.notBinding}</AlertDescription>
				</Alert>
				{data.summary && <p className="mt-4 text-lg">{data.summary}</p>}
				{data.cover_image && (
					<img
						src={data.cover_image}
						alt=""
						className="mt-4 max-w-full rounded-md"
					/>
				)}
				<Markdown
					source={data.body}
					kodCards={kodCards}
					atiflar={atiflar}
					className="mt-4"
				/>
				{data.source_url && isWebUrl(data.source_url) && (
					<p className="mt-6">
						{messages.yazilar.source}:{" "}
						<a
							href={data.source_url}
							rel="noopener noreferrer nofollow"
							className="underline underline-offset-2"
						>
							{messages.yazilar.sourceLink}
						</a>
					</p>
				)}
			</article>
			{data.codes.length > 0 && (
				<section className="mt-8" aria-labelledby="bagli-kodlar">
					<h2 id="bagli-kodlar" className="text-lg font-semibold">
						{messages.yazilar.linkedCodes}
					</h2>
					<ul className="mt-2 space-y-1">
						{data.codes.map(({ code, name }) => (
							<li key={code}>
								{name === null ? (
									<span className="text-muted-foreground">
										<span className="font-mono">{formatCode(code)}</span>{" "}
										{messages.yazilar.notInEdition}
									</span>
								) : (
									<Link
										to="/tarife/$kod"
										params={{ kod: code }}
										className="underline"
									>
										<span className="font-mono">{formatCode(code)}</span>{" "}
										{plainName(name)}
									</Link>
								)}
							</li>
						))}
					</ul>
				</section>
			)}
			<p className="mt-8">
				<Link to="/yazilar" className="underline">
					{messages.yazilar.all}
				</Link>
			</p>
		</main>
	);
}
