import { createFileRoute } from "@tanstack/react-router";
import { PostEditor } from "#/components/post-editor";

export const Route = createFileRoute("/yonetim/yazilar/yeni")({
	component: () => <PostEditor />,
});
