import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AreaLayout } from "#/components/area";
import { messages } from "#/lib/messages";
import { useMock } from "#/lib/mock/store";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/profil")({
	head: () =>
		pageHead({
			title: `${messages.profile.heading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: ProfileLayout,
});

function ProfileLayout() {
	const { saved, lists, history, bookmarks } = useMock();
	const t = messages.profile.tabs;
	return (
		<AreaLayout
			title={messages.profile.heading}
			navLabel={messages.profile.nav}
			need="user"
			links={[
				{ to: "/profil", label: t.saved, exact: true, count: saved.length },
				{ to: "/profil/listeler", label: t.lists, count: lists.length },
				{ to: "/profil/hesaplamalar", label: t.history, count: history.length },
				{ to: "/profil/yazilar", label: t.bookmarks, count: bookmarks.length },
				{ to: "/profil/ayarlar", label: t.settings },
			]}
		>
			<Outlet />
		</AreaLayout>
	);
}
