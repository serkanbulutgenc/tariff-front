import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AreaLayout } from "#/components/area";
import { messages } from "#/lib/messages";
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
	const t = messages.profile.tabs;
	return (
		<AreaLayout
			title={messages.profile.heading}
			navLabel={messages.profile.nav}
			need="user"
			links={[
				{ to: "/profil", label: t.saved, exact: true },
				{ to: "/profil/listeler", label: t.lists },
				{ to: "/profil/son", label: t.recent },
				{ to: "/profil/ayarlar", label: t.settings },
			]}
		>
			<Outlet />
		</AreaLayout>
	);
}
