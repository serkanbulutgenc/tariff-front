import { useQuery } from "@tanstack/react-query";
import {
	Link,
	Outlet,
	useNavigate,
	useRouterState,
} from "@tanstack/react-router";
import {
	ArrowLeft,
	Database,
	Globe,
	LayoutDashboard,
	ListChecks,
	LogOut,
	Newspaper,
	Users,
} from "lucide-react";
import { useState } from "react";
import { NotFound } from "#/components/fallbacks";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import {
	Sidebar,
	SidebarContent,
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
									<SidebarMenuItem>
										<SidebarMenuButton
											asChild
											className="data-[status=active]:bg-sidebar-accent data-[status=active]:font-semibold data-[status=active]:text-sidebar-accent-foreground"
										>
											<Link to="/yonetim/kalemler">
												<ListChecks aria-hidden="true" />
												<span>{messages.kalemler.heading}</span>
											</Link>
										</SidebarMenuButton>
									</SidebarMenuItem>
									<SidebarMenuItem>
										<SidebarMenuButton
											asChild
											className="data-[status=active]:bg-sidebar-accent data-[status=active]:font-semibold data-[status=active]:text-sidebar-accent-foreground"
										>
											<Link to="/yonetim/uyelikler">
												<Globe aria-hidden="true" />
												<span>{messages.uyelik.heading}</span>
											</Link>
										</SidebarMenuButton>
									</SidebarMenuItem>
								</SidebarMenu>
							</SidebarGroupContent>
						</SidebarGroup>
					</nav>
				</SidebarContent>
			</Sidebar>
			<div className="flex min-w-0 flex-1 flex-col">
				<PanelHeader email={yonetici.email} onLogout={logout} failed={failed} />
				{/* The page's <main>, which SidebarInset renders. */}
				<SidebarInset className="min-w-0 p-4 sm:p-8">
					<Outlet />
				</SidebarInset>
			</div>
		</SidebarProvider>
	);
}

/** The section the Yönetici is in, by its path. */
function useSectionTitle() {
	const path = useRouterState({ select: (state) => state.location.pathname });
	if (path.startsWith("/yonetim/uyeler")) return messages.uyeler.heading;
	if (path.startsWith("/yonetim/yazilar")) return messages.yazi.heading;
	if (path.startsWith("/yonetim/tarife")) return messages.tarife.heading;
	if (path.startsWith("/yonetim/kalemler")) return messages.kalemler.heading;
	if (path.startsWith("/yonetim/uyelikler")) return messages.uyelik.heading;
	return messages.panel.overview;
}

/** The panel's top bar: where this is, and the Yönetici's own menu. */
function PanelHeader({
	email,
	onLogout,
	failed,
}: {
	email: string;
	onLogout: () => void;
	failed: boolean;
}) {
	const section = useSectionTitle();

	return (
		<header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-input bg-card px-4 sm:px-8">
			<SidebarTrigger />
			<p className="min-w-0 flex-1 truncate">
				<span className="text-muted-foreground">{messages.panel.title}</span>
				<span aria-hidden="true" className="px-2 text-muted-foreground">
					/
				</span>
				<span className="font-bold">{section}</span>
			</p>
			{failed && (
				<p role="alert" className="text-sm">
					{messages.auth.logoutFailed}
				</p>
			)}
			<DropdownMenu>
				<DropdownMenuTrigger
					className="flex size-9 items-center justify-center rounded-md border border-input bg-copy-blue font-mono text-base font-bold uppercase outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent"
					aria-label={`${messages.panel.account}: ${email}`}
				>
					<span aria-hidden="true">{email.slice(0, 1)}</span>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuLabel>
						<span className="block text-xs text-muted-foreground">
							{messages.panel.signedInAs}
						</span>
						<span className="block font-semibold break-all">{email}</span>
					</DropdownMenuLabel>
					<DropdownMenuSeparator />
					<DropdownMenuItem asChild>
						<Link to="/">
							<ArrowLeft aria-hidden="true" />
							{messages.panel.backToSite}
						</Link>
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={onLogout}>
						<LogOut aria-hidden="true" />
						{messages.auth.logout}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</header>
	);
}
