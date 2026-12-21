import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Comb, MockNote, pageClass, Sheet } from "#/components/box";
import { BookmarkButton } from "#/components/post-card";
import { messages } from "#/lib/messages";
import { formatDate } from "#/lib/mock/format";
import { useMock } from "#/lib/mock/store";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/yazilar/$slug")({
	head: () => pageHead({ noindex: true }),
	component: PostPage,
});

function PostPage() {
	const { slug } = Route.useParams();
	const { posts, session } = useMock();
	const post = posts.find(
		(p) =>
			p.slug === slug &&
			(p.status === "published" || session?.role === "admin"),
	);
	if (!post) throw notFound();

	return (
		<main className={pageClass}>
			<title>{`${post.title} | ${messages.app.title}`}</title>
			<Link to="/yazilar" className="text-sm underline">
				{messages.posts.back}
			</Link>
			<div className="mt-4 grid gap-6 lg:grid-cols-[1fr_18rem]">
				<article className="min-w-0">
					<h1 className="max-w-[28ch] text-3xl font-extrabold sm:text-4xl">
						{post.title}
					</h1>
					<p className="mt-3 text-sm text-muted-foreground">
						{messages.posts.by} {post.author} ·{" "}
						<time dateTime={post.publishedAt}>
							{formatDate(post.publishedAt)}
						</time>
						{post.status === "draft" && ` · ${messages.admin.posts.draft}`}
					</p>
					<p className="mt-4 max-w-[65ch] text-lg font-medium">
						{post.summary}
					</p>
					<div className="mt-4 max-w-[65ch] space-y-4">
						{post.paragraphs.map((text) => (
							<p key={text}>{text}</p>
						))}
					</div>
					<div className="mt-6">
						<BookmarkButton slug={post.slug} />
					</div>
				</article>
				<div className="space-y-6 self-start">
					{post.codes.length > 0 && (
						<Sheet id="post-codes" label={messages.posts.about}>
							<ul className="space-y-3">
								{post.codes.map((code) => (
									<li key={code}>
										<Link
											to="/tarife/$kod"
											params={{ kod: code }}
											aria-label={code}
										>
											<Comb code={code} />
										</Link>
									</li>
								))}
							</ul>
						</Sheet>
					)}
					<MockNote />
				</div>
			</div>
		</main>
	);
}
