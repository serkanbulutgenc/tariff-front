import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Field, pageClass, Sheet } from "#/components/box";
import { PostCard } from "#/components/post-card";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { yazilarForCodeQuery, yazilarQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { siteOriginQuery } from "#/lib/origin";
import { pageCount } from "#/lib/search";
import { canonicalUrl, pageHead } from "#/lib/seo";

type PostsSearch = { kod?: string; sayfa?: number };

export const Route = createFileRoute("/yazilar/")({
	validateSearch: (search: Record<string, unknown>): PostsSearch => {
		const kod =
			typeof search.kod === "string" ? search.kod.replace(/\D/g, "") : "";
		const sayfa = Number(search.sayfa);
		return {
			...(kod ? { kod: kod.slice(0, 12) } : {}),
			...(Number.isInteger(sayfa) && sayfa > 1 ? { sayfa } : {}),
		};
	},
	loaderDeps: ({ search }) => search,
	loader: async ({ context, deps }) => {
		if (deps.kod) {
			await context.queryClient.ensureQueryData(yazilarForCodeQuery(deps.kod));
		} else {
			await context.queryClient.ensureQueryData(yazilarQuery(deps.sayfa ?? 1));
		}
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData }) =>
		pageHead({
			title: `${messages.posts.heading} | ${messages.app.title}`,
			canonical: canonicalUrl(loaderData ?? null, "/yazilar"),
			noindex: true,
		}),
	component: Posts,
});

function Posts() {
	const { kod, sayfa = 1 } = Route.useSearch();
	return (
		<main className={pageClass}>
			<h1 className="text-3xl font-extrabold">{messages.posts.heading}</h1>
			<p className="mt-2 mb-6 max-w-[65ch]">{messages.posts.intro}</p>
			<div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
				{kod ? <ByCode code={kod} /> : <All page={sayfa} />}
				<Sheet
					id="posts-filter"
					label={messages.posts.filterHeading}
					className="self-start"
				>
					<form method="get" action="/yazilar" className="space-y-3">
						<Field label={messages.posts.filterLabel} htmlFor="kod">
							<Input
								id="kod"
								name="kod"
								inputMode="numeric"
								defaultValue={kod}
								placeholder={messages.posts.filterPlaceholder}
							/>
						</Field>
						<div className="flex gap-2">
							<Button type="submit">{messages.posts.filterSubmit}</Button>
							{kod && (
								<Link
									to="/yazilar"
									className="inline-flex h-10 items-center px-3 text-sm font-semibold underline"
								>
									{messages.posts.filterClear}
								</Link>
							)}
						</div>
					</form>
				</Sheet>
			</div>
		</main>
	);
}

function List({
	posts,
	children,
}: {
	posts: React.ComponentProps<typeof PostCard>["post"][] | null;
	children?: React.ReactNode;
}) {
	return (
		<Sheet id="posts-list" label={messages.posts.listLabel} copy="pink">
			{posts === null ? (
				<p role="alert">{messages.posts.unavailable}</p>
			) : posts.length === 0 ? (
				<p>{messages.posts.empty}</p>
			) : (
				<ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
					{posts.map((post) => (
						<li key={post.slug}>
							<PostCard post={post} />
						</li>
					))}
				</ul>
			)}
			{children}
		</Sheet>
	);
}

function ByCode({ code }: { code: string }) {
	const { data } = useSuspenseQuery(yazilarForCodeQuery(code));
	return <List posts={data?.results ?? null} />;
}

function All({ page }: { page: number }) {
	const { data } = useSuspenseQuery(yazilarQuery(page));
	const pages = data ? pageCount(data.count, data.page_size) : 1;
	return (
		<List posts={data?.results ?? null}>
			{(pages > 1 || page > 1) && (
				<nav
					className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-4 text-sm"
					aria-label={messages.posts.pagination}
				>
					{page > 1 ? (
						<Link
							to="/yazilar"
							search={{ sayfa: page > 2 ? page - 1 : undefined }}
							className="underline"
						>
							{messages.posts.previous}
						</Link>
					) : (
						<span />
					)}
					<span>
						{messages.posts.page} {page} / {pages}
					</span>
					{page < pages ? (
						<Link
							to="/yazilar"
							search={{ sayfa: page + 1 }}
							className="underline"
						>
							{messages.posts.next}
						</Link>
					) : (
						<span />
					)}
				</nav>
			)}
		</List>
	);
}
