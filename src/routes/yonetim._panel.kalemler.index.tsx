import { createFileRoute } from "@tanstack/react-router";
import { KalemList } from "#/components/panel/kalem-list";
import { parseListSearch } from "#/lib/kalemler";

export const Route = createFileRoute("/yonetim/_panel/kalemler/")({
	validateSearch: parseListSearch,
	component: ListPage,
});

function ListPage() {
	return <KalemList search={Route.useSearch()} />;
}
