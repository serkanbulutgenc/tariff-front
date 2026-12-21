import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AreaLayout } from "#/components/area";
import { messages } from "#/lib/messages";
import { useMock } from "#/lib/mock/store";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/yonetim")({
	head: () =>
		pageHead({
			title: `${messages.admin.heading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: AdminLayout,
});

function AdminLayout() {
	const { posts, users } = useMock();
	const t = messages.admin.tabs;
	return (
		<AreaLayout
			title={messages.admin.heading}
			navLabel={messages.admin.nav}
			need="admin"
			links={[
				{ to: "/yonetim", label: t.overview, exact: true },
				{ to: "/yonetim/yazilar", label: t.posts, count: posts.length },
				{ to: "/yonetim/kullanicilar", label: t.users, count: users.length },
				{ to: "/yonetim/veri", label: t.data },
			]}
		>
			<Outlet />
		</AreaLayout>
	);
}
