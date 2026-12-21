import { createFileRoute, Link } from "@tanstack/react-router";
import { Field, MockNote, pageClass, Sheet } from "#/components/box";
import { PostCard } from "#/components/post-card";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";
import { useMock } from "#/lib/mock/store";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/yazilar/")({
	validateSearch: (search: Record<string, unknown>): { kod?: string } => {
		const kod =
			typeof search.kod === "string" ? search.kod.replace(/\D/g, "") : "";
		return kod ? { kod: kod.slice(0, 12) } : {};
	},
	head: () =>
		pageHead({
			title: `${messages.posts.heading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: Posts,
});

function Posts() {
	const { kod } = Route.useSearch();
	const { posts } = useMock();
	const shown = posts
		.filter((p) => p.status === "published")
		.filter(
			(p) =>
				!kod || p.codes.some((c) => kod.startsWith(c) || c.startsWith(kod)),
		)
		.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

	return (
		<main className={pageClass}>
			<h1 className="text-3xl font-extrabold">{messages.posts.heading}</h1>
			<p className="mt-2 max-w-[65ch]">{messages.posts.intro}</p>
			<div className="mt-4 mb-6">
				<MockNote />
			</div>
			<div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
				<Sheet id="posts-list" label={messages.posts.listLabel} copy="pink">
					{shown.length === 0 ? (
						<p>{messages.posts.empty}</p>
					) : (
						<ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
							{shown.map((post) => (
								<li key={post.id}>
									<PostCard post={post} />
								</li>
							))}
						</ul>
					)}
				</Sheet>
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
