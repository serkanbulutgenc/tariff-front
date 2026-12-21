import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { yazilarForCodeQuery } from "#/lib/api/queries";
import type { components } from "#/lib/api/schema.gen";
import { formatDate } from "#/lib/format";
import { messages } from "#/lib/messages";

type Summary = components["schemas"]["PublicYaziSummary"];

/** One post in a list: title link, summary, date. */
export function PostCard({ post }: { post: Summary }) {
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
			{post.summary && <p className="max-w-[65ch] text-sm">{post.summary}</p>}
			<p className="text-xs text-muted-foreground">
				<time dateTime={post.published_at}>
					{formatDate(post.published_at)}
				</time>
			</p>
		</article>
	);
}

/** The posts about a code, under its rates. Never breaks its page. */
export function RelatedPosts({ code }: { code: string }) {
	const { data } = useQuery(yazilarForCodeQuery(code));
	const related = data?.results ?? [];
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
				<li key={post.slug}>
					<PostCard post={post} />
				</li>
			))}
		</ul>
	);
}
