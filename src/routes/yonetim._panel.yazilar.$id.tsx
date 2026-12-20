import { createFileRoute, notFound } from "@tanstack/react-router";
import { YaziEditor } from "#/components/panel/yazi-editor";

export const Route = createFileRoute("/yonetim/_panel/yazilar/$id")({
	beforeLoad: ({ params }) => {
		if (!/^[1-9]\d{0,14}$/.test(params.id)) throw notFound();
	},
	component: EditorPage,
});

function EditorPage() {
	const { id } = Route.useParams();
	return <YaziEditor id={Number(id)} />;
}
