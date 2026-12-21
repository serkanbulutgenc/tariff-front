import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { pageClass, Sheet, Stamp } from "#/components/box";
import { PostCard } from "#/components/post-card";
import { sectionsQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { useMock } from "#/lib/mock/store";
import { siteOriginQuery } from "#/lib/origin";
import { canonicalUrl, pageHead } from "#/lib/seo";

export const Route = createFileRoute("/")({
	loader: async ({ context }) => {
		await context.queryClient.ensureQueryData(sectionsQuery());
		return context.queryClient.ensureQueryData(siteOriginQuery());
	},
	head: ({ loaderData }) =>
		pageHead({ canonical: canonicalUrl(loaderData ?? null, "/") }),
	component: Home,
});

function Home() {
	const { data } = useSuspenseQuery(sectionsQuery());

	if (data === null) {
		return (
			<main className={pageClass}>
				<h1 className="text-2xl font-extrabold">{messages.home.heading}</h1>
				<p className="mt-4">{messages.home.notPublished}</p>
			</main>
		);
	}

	return (
		<main className={pageClass}>
			<header className="mb-6 flex flex-wrap items-end justify-between gap-4">
				<div>
					<p className="text-sm text-muted-foreground">
						{messages.tariff.edition}: {data.edition}
					</p>
					<h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">
						{messages.home.heading}
					</h1>
				</div>
				<Stamp />
			</header>
			<div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
				<Sheet id="sections-heading" label={messages.home.sections}>
					<nav aria-labelledby="sections-heading">
						<ul className="grid gap-x-8 sm:grid-cols-2">
							{data.sections.map((section) => (
								<li key={section.no} className="border-b border-border">
									<Link
										to="/bolum/$no"
										params={{ no: String(section.no) }}
										className="-mx-2 flex gap-3 rounded-md px-2 py-2 hover:bg-accent"
									>
										<span className="w-9 shrink-0 font-mono font-bold tab-nums">
											{section.no}
										</span>
										<span className="underline decoration-input underline-offset-4">
											{section.name}
										</span>
									</Link>
								</li>
							))}
						</ul>
					</nav>
				</Sheet>
				<LatestPosts />
			</div>
		</main>
	);
}

function LatestPosts() {
	const { posts } = useMock();
	const latest = posts
		.filter((p) => p.status === "published")
		.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
		.slice(0, 4);

	return (
		<Sheet
			id="latest-heading"
			label={messages.home.latestPosts}
			copy="pink"
			className="self-start"
			aside={
				<Link
					to="/yazilar"
					className="text-xs font-semibold normal-case underline"
				>
					{messages.home.allPosts}
				</Link>
			}
		>
			<ul className="space-y-5">
				{latest.map((post) => (
					<li key={post.id}>
						<PostCard post={post} />
					</li>
				))}
			</ul>
		</Sheet>
	);
}
