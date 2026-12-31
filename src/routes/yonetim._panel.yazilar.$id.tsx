import { createFileRoute, notFound } from "@tanstack/react-router";
import { YaziEditor } from "#/components/panel/yazi-editor";
import { parseYaziSearch } from "#/lib/yazi";

/**
 * "yeni" is a Yazı that is not saved yet. It is the same route as a saved one, so
 * the editor stays as it is when the first save gives it an id.
 */
export const Route = createFileRoute("/yonetim/_panel/yazilar/$id")({
	beforeLoad: ({ params }) => {
		if (!/^(yeni|[1-9]\d{0,14})$/.test(params.id)) throw notFound();
	},
	// The list's, to go back to it as it was.
	validateSearch: parseYaziSearch,
	component: EditorPage,
});

function EditorPage() {
	const { id } = Route.useParams();
	return (
		<YaziEditor
			id={id === "yeni" ? null : Number(id)}
			search={Route.useSearch()}
		/>
	);
}
