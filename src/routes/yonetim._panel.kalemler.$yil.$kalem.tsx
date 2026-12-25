import { createFileRoute, notFound } from "@tanstack/react-router";
import { KalemEditor } from "#/components/panel/kalem-editor";
import { isItemKey, parseListSearch, parseYear } from "#/lib/kalemler";

export const Route = createFileRoute("/yonetim/_panel/kalemler/$yil/$kalem")({
	// The list's filters, to go back to.
	validateSearch: parseListSearch,
	beforeLoad: ({ params }) => {
		if (!parseYear(params.yil) || !isItemKey(params.kalem)) throw notFound();
	},
	component: EditorPage,
});

function EditorPage() {
	const { yil, kalem } = Route.useParams();
	return (
		<KalemEditor year={Number(yil)} kalem={kalem} search={Route.useSearch()} />
	);
}
