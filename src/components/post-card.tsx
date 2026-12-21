import { Link } from "@tanstack/react-router";
import { messages } from "#/lib/messages";
import { formatDate } from "#/lib/mock/format";
import { actions, useMock } from "#/lib/mock/store";
import type { Post } from "#/lib/mock/types";

/** One post in a list: title link, summary, date. */
export function PostCard({ post }: { post: Post }) {
	return (
		<article className="flex flex-col gap-1">
			<h3 className="font-bold">
				<Link
					to="/yazilar/$slug"
					params={{ slug: post.slug }}
					className="underline decoration-input underline-offset-4 hover:decoration-current"
				>
					{post.title}
				</Link>
			</h3>
			<p className="max-w-[65ch] text-sm">{post.summary}</p>
			<p className="text-xs text-muted-foreground">
				<time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
			</p>
		</article>
	);
}

export function BookmarkButton({ slug }: { slug: string }) {
	const { session, bookmarks } = useMock();
	if (!session) return null;
	const on = bookmarks.includes(slug);
	return (
		<button
			type="button"
			aria-pressed={on}
			onClick={() => actions.toggleBookmark(slug)}
			className="h-9 rounded-md border border-input bg-card px-3 text-sm font-semibold hover:bg-accent aria-pressed:bg-accent"
		>
			{on ? messages.posts.bookmarked : messages.posts.bookmark}
		</button>
	);
}

/** The posts about a code, under its rates. */
export function RelatedPosts({ code }: { code: string }) {
	const { posts } = useMock();
	const related = posts.filter(
		(p) =>
			p.status === "published" &&
			p.codes.some((c) => code.startsWith(c) || c.startsWith(code)),
	);
	if (related.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				{messages.posts.relatedNone}
			</p>
		);
	}
	return (
		<ul className="space-y-5" aria-label={messages.posts.related}>
			{related.map((post) => (
				<li key={post.id}>
					<PostCard post={post} />
				</li>
			))}
		</ul>
	);
}
