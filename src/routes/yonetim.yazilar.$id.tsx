import { createFileRoute } from "@tanstack/react-router";
import { PostEditor } from "#/components/post-editor";
import { messages } from "#/lib/messages";
import { useMock } from "#/lib/mock/store";

export const Route = createFileRoute("/yonetim/yazilar/$id")({
	component: Edit,
});

function Edit() {
	const { id } = Route.useParams();
	const { posts } = useMock();
	const post = posts.find((p) => p.id === id);
	if (!post) return <p role="alert">{messages.admin.posts.notFound}</p>;
	// Keyed so that the form's defaults follow the post.
	return <PostEditor key={post.id} post={post} />;
}
