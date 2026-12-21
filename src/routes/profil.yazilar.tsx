import { createFileRoute } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { BookmarkButton, PostCard } from "#/components/post-card";
import { messages } from "#/lib/messages";
import { useMock } from "#/lib/mock/store";

export const Route = createFileRoute("/profil/yazilar")({
	component: Bookmarks,
});

function Bookmarks() {
	const { posts, bookmarks } = useMock();
	const shown = bookmarks
		.map((slug) =>
			posts.find((p) => p.slug === slug && p.status === "published"),
		)
		.filter((p) => p !== undefined);
	return (
		<Sheet
			id="bookmarks-heading"
			label={messages.profile.tabs.bookmarks}
			copy="pink"
		>
			{shown.length === 0 ? (
				<p>{messages.profile.bookmarksEmpty}</p>
			) : (
				<ul className="space-y-5">
					{shown.map((post) => (
						<li
							key={post.id}
							className="flex flex-wrap items-start justify-between gap-3"
						>
							<PostCard post={post} />
							<BookmarkButton slug={post.slug} />
						</li>
					))}
				</ul>
			)}
		</Sheet>
	);
}
