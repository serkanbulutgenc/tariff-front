import { createFileRoute } from "@tanstack/react-router";
import { UyelikEditor } from "#/components/panel/uyelik-editor";
import { UyelikList } from "#/components/panel/uyelik-list";
import { parseUyelikSearch } from "#/lib/uyelik";

export const Route = createFileRoute("/yonetim/_panel/uyelikler")({
	validateSearch: parseUyelikSearch,
	component: Page,
});

function Page() {
	const search = Route.useSearch();
	return search.yil && search.grup ? (
		<UyelikEditor year={search.yil} group={search.grup} />
	) : (
		<UyelikList search={search} />
	);
}
