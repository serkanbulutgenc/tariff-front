import { createFileRoute } from "@tanstack/react-router";
import { YaziList } from "#/components/panel/yazi-list";
import { parseYaziSearch } from "#/lib/yazi";

export const Route = createFileRoute("/yonetim/_panel/yazilar/")({
	validateSearch: parseYaziSearch,
	component: ListPage,
});

function ListPage() {
	return <YaziList search={Route.useSearch()} />;
}
