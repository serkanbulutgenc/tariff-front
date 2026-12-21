import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Comb, pageClass, Sheet } from "#/components/box";
import { Markdown } from "#/components/markdown";
import { yaziQuery } from "#/lib/api/queries";
import { formatDate } from "#/lib/format";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead } from "#/lib/seo";

const safeUrl = (url: string) => /^https?:\/\//i.test(url);

export const Route = createFileRoute("/yazilar/$slug")({
	loader: async ({ context, params }) => {
		const yazi = await context.queryClient.ensureQueryData(
			yaziQuery(params.slug),
		);
		const origin = await context.queryClient.ensureQueryData(siteOriginQuery());
		return { yazi, origin };
	},
	head: ({ loaderData }) =>
		loaderData
			? pageHead({
					title: `${loaderData.yazi.title} | ${messages.app.title}`,
					description: loaderData.yazi.summary || undefined,
					canonical: canonicalUrl(
						loaderData.origin,
						`/yazilar/${loaderData.yazi.slug}`,
					),
				})
			: {},
	component: PostPage,
});

function PostPage() {
	const { slug } = Route.useParams();
	const { data: post } = useSuspenseQuery(yaziQuery(slug));

	return (
		<main className={pageClass}>
			<Link to="/yazilar" className="text-sm underline">
				{messages.posts.back}
			</Link>
			<div className="mt-4 grid gap-6 lg:grid-cols-[1fr_18rem]">
				<article className="min-w-0">
					<h1 className="max-w-[28ch] text-3xl font-extrabold sm:text-4xl">
						{post.title}
					</h1>
					<p className="mt-3 text-sm text-muted-foreground">
						<time dateTime={post.published_at}>
							{formatDate(post.published_at)}
						</time>
						{post.updated_at && (
							<>
								{" · "}
								{messages.posts.updated}{" "}
								<time dateTime={post.updated_at}>
									{formatDate(post.updated_at)}
								</time>
							</>
						)}
					</p>
					{post.summary && (
						<p className="mt-4 max-w-[65ch] text-lg font-medium">
							{post.summary}
						</p>
					)}
					{safeUrl(post.cover_image) && (
						<img
							src={post.cover_image}
							alt=""
							className="mt-4 max-h-80 w-full max-w-[65ch] rounded-md border border-border object-cover"
						/>
					)}
					<div className="mt-4">
						<Markdown source={post.body} />
					</div>
					{safeUrl(post.source_url) && (
						<p className="mt-6 text-sm">
							{messages.posts.source}:{" "}
							<a
								href={post.source_url}
								rel="noopener noreferrer"
								className="underline"
							>
								{new URL(post.source_url).hostname}
							</a>
						</p>
					)}
				</article>
				{post.codes.length > 0 && (
					<Sheet
						id="post-codes"
						label={messages.posts.about}
						className="self-start"
					>
						<ul className="space-y-3">
							{post.codes.map(({ code, name }) => (
								<li key={code}>
									<Link
										to="/tarife/$kod"
										params={{ kod: code }}
										aria-label={code}
									>
										<Comb code={code} />
									</Link>
									{name && <p className="mt-1 text-sm">{name}</p>}
								</li>
							))}
						</ul>
					</Sheet>
				)}
			</div>
		</main>
	);
}
