import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, useNavigate } from "@tanstack/react-router";
import { Database, LayoutDashboard, Newspaper, Users } from "lucide-react";
import { useState } from "react";
import { NotFound } from "#/components/fallbacks";
import { Button } from "#/components/ui/button";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarTrigger,
} from "#/components/ui/sidebar";
import { type Yonetici, yoneticiQuery } from "#/lib/admin";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";

/**
 * The panel, for a Yönetici only. Everyone else gets the 404 page; the server
 * renders nothing, as it cannot know who is asking.
 */
export function PanelLayout() {
	const { session } = useSession();
	if (!session) return null;
	if (session.status === "error") return <Unavailable />;
	if (session.status !== "authenticated") return <NotFound />;
	return <ForMember />;
}

function Unavailable({ retry }: { retry?: () => void }) {
	return (
		<p className="p-8" role="alert">
			{messages.panel.unavailable}{" "}
			{retry && (
				<button type="button" className="underline" onClick={retry}>
					{messages.error.retry}
				</button>
			)}
		</p>
	);
}

/** Asks the server whether this Üye is a Yönetici. */
function ForMember() {
	const { data, isError, refetch } = useQuery(yoneticiQuery());
	if (isError) return <Unavailable retry={() => refetch()} />;
	if (data === undefined) return null;
	return data ? <Panel yonetici={data} /> : <NotFound />;
}

function Panel({ yonetici }: { yonetici: Yonetici }) {
	const { setSession } = useSession();
	const navigate = useNavigate();
	const [failed, setFailed] = useState(false);

	async function logout() {
		setFailed(false);
		const result = await browserAuth().logout();
		if (result.status !== "anonymous") {
			setFailed(true);
			return;
		}
		setSession(result);
		await navigate({ to: "/" });
	}

	return (
		<SidebarProvider>
			<Sidebar>
				<SidebarHeader>
					<p className="px-2 py-1 font-bold">{messages.panel.title}</p>
				</SidebarHeader>
				<SidebarContent>
					<nav aria-label={messages.panel.title}>
						<SidebarGroup>
							<SidebarGroupContent>
								<SidebarMenu>
									<SidebarMenuItem>
										<SidebarMenuButton
											asChild
											className="data-[status=active]:bg-sidebar-accent data-[status=active]:font-semibold data-[status=active]:text-sidebar-accent-foreground"
										>
											<Link to="/yonetim" activeOptions={{ exact: true }}>
												<LayoutDashboard aria-hidden="true" />
												<span>{messages.panel.overview}</span>
											</Link>
										</SidebarMenuButton>
									</SidebarMenuItem>
									<SidebarMenuItem>
										<SidebarMenuButton
											asChild
											className="data-[status=active]:bg-sidebar-accent data-[status=active]:font-semibold data-[status=active]:text-sidebar-accent-foreground"
										>
											<Link to="/yonetim/uyeler">
												<Users aria-hidden="true" />
												<span>{messages.uyeler.heading}</span>
											</Link>
										</SidebarMenuButton>
									</SidebarMenuItem>
									<SidebarMenuItem>
										<SidebarMenuButton
											asChild
											className="data-[status=active]:bg-sidebar-accent data-[status=active]:font-semibold data-[status=active]:text-sidebar-accent-foreground"
										>
											<Link to="/yonetim/yazilar">
												<Newspaper aria-hidden="true" />
												<span>{messages.yazi.heading}</span>
											</Link>
										</SidebarMenuButton>
									</SidebarMenuItem>
									<SidebarMenuItem>
										<SidebarMenuButton
											asChild
											className="data-[status=active]:bg-sidebar-accent data-[status=active]:font-semibold data-[status=active]:text-sidebar-accent-foreground"
										>
											<Link to="/yonetim/tarife">
												<Database aria-hidden="true" />
												<span>{messages.tarife.heading}</span>
											</Link>
										</SidebarMenuButton>
									</SidebarMenuItem>
								</SidebarMenu>
							</SidebarGroupContent>
						</SidebarGroup>
					</nav>
				</SidebarContent>
				<SidebarFooter>
					<p className="px-2 text-sm break-all">{yonetici.email}</p>
					<Link to="/" className="px-2 text-sm underline">
						{messages.panel.backToSite}
					</Link>
					<Button type="button" variant="outline" size="sm" onClick={logout}>
						{messages.auth.logout}
					</Button>
					{failed && (
						<p role="alert" className="px-2 text-sm">
							{messages.auth.logoutFailed}
						</p>
					)}
				</SidebarFooter>
			</Sidebar>
			{/* The page's <main>, which SidebarInset renders. */}
			<SidebarInset className="min-w-0 p-4 sm:p-8">
				<SidebarTrigger className="mb-4 self-start" />
				<Outlet />
			</SidebarInset>
		</SidebarProvider>
	);
}
