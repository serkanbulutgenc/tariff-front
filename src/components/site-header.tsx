import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import {
	Info,
	ListTree,
	type LucideIcon,
	Menu,
	Newspaper,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AccountNav } from "#/components/account-nav";
import { SearchForm } from "#/components/search-form";
import { ThemeButton } from "#/components/theme-button";
import { messages } from "#/lib/messages";
import { yaziEnabledQuery } from "#/lib/public-yazi";
import { parseSearchParams } from "#/lib/search";
import type { Theme } from "#/lib/theme";
import { cn } from "#/lib/utils";

// A bordered pill, which takes Blue Copy when it is the current area.
const pill =
	"inline-flex items-center gap-2 rounded-md border border-transparent px-3 py-1.5 text-sm font-semibold hover:border-input aria-[current=page]:border-input aria-[current=page]:bg-copy-blue";

type Item = {
	key: string;
	label: string;
	current: boolean;
	Icon: LucideIcon;
};

/** The header of every page. */
export function SiteHeader({ theme }: { theme: Theme | null }) {
	const { pathname, query } = useRouterState({
		select: ({ location }) => ({
			pathname: location.pathname,
			// On the search page the box shows what was searched for.
			query:
				location.pathname === "/ara"
					? parseSearchParams(location.search).q
					: undefined,
		}),
	});
	const [open, setOpen] = useState(false);

	// Nothing at all while YAZI_ENABLED is off.
	const { data: yazilar } = useQuery(yaziEnabledQuery());

	// A new page is a closed menu.
	// biome-ignore lint/correctness/useExhaustiveDependencies: closes on navigation
	useEffect(() => setOpen(false), [pathname]);

	// Escape closes the menu while it is open.
	useEffect(() => {
		if (!open) return;
		const close = (event: KeyboardEvent) => {
			if (event.key === "Escape") setOpen(false);
		};
		document.addEventListener("keydown", close);
		return () => document.removeEventListener("keydown", close);
	}, [open]);

	const items: Item[] = [
		{
			key: "tarife",
			label: messages.nav.tarife,
			Icon: ListTree,
			current:
				pathname === "/tarife" ||
				pathname.startsWith("/bolum/") ||
				pathname.startsWith("/tarife/"),
		},
		...(yazilar
			? [
					{
						key: "yazilar",
						label: messages.yazilar.navLabel,
						Icon: Newspaper,
						current: pathname.startsWith("/yazilar"),
					},
				]
			: []),
		{
			key: "hakkinda",
			label: messages.nav.about,
			Icon: Info,
			current: pathname === "/hakkinda",
		},
	];

	return (
		<header className="border-b border-input bg-card">
			<div className="mx-auto max-w-6xl px-4 py-3 sm:px-8">
				<div className="flex items-center gap-x-4 md:gap-x-6">
					<Link
						to="/"
						className="flex shrink-0 items-center gap-2 text-lg font-extrabold"
					>
						<span className="comb text-sm" aria-hidden="true">
							<span>GT</span>
							<span>İP</span>
						</span>
						{messages.app.title}
					</Link>
					<div className="ml-auto flex items-center gap-3">
						<ThemeButton theme={theme} className="hidden sm:flex" />
						<AccountNav />
						<button
							type="button"
							className="flex size-9 items-center justify-center rounded-md border border-input outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 md:hidden"
							aria-expanded={open}
							aria-controls="site-menu"
							aria-label={open ? messages.nav.closeMenu : messages.nav.openMenu}
							onClick={() => setOpen((value) => !value)}
						>
							{open ? (
								<X aria-hidden="true" className="size-5" />
							) : (
								<Menu aria-hidden="true" className="size-5" />
							)}
						</button>
					</div>
				</div>
				{/* Between the brand row and the search, centered; a phone has the menu. */}
				<nav
					aria-label={messages.nav.main}
					className="mt-3 hidden justify-center md:flex"
				>
					<ul className="flex items-center gap-1">
						{items.map((item) => (
							<li key={item.key}>
								<NavLink item={item} />
							</li>
						))}
					</ul>
				</nav>
				{/* The phone menu: the same links, the theme, and a visitor's way in. */}
				<div
					id="site-menu"
					hidden={!open}
					className={cn("mt-3 border-t border-input pt-3 md:hidden")}
				>
					<nav aria-label={messages.nav.main}>
						<ul className="flex flex-col gap-1">
							{items.map((item) => (
								<li key={item.key}>
									<NavLink item={item} className="flex py-3" />
								</li>
							))}
						</ul>
					</nav>
					<div className="mt-3 flex flex-wrap items-center gap-3">
						<ThemeButton theme={theme} showLabel className="sm:hidden" />
						<AccountNav placement="menu" />
					</div>
				</div>
				{/* A row of its own, so that it has room on a narrow screen. The
				    landing page has its own, larger box. */}
				{pathname !== "/" && (
					<div className="mt-3">
						<SearchForm defaultValue={query} />
					</div>
				)}
			</div>
		</header>
	);
}

function NavLink({ item, className }: { item: Item; className?: string }) {
	const aria = item.current ? ({ "aria-current": "page" } as const) : {};
	const common = { className: cn(pill, className), ...aria };
	switch (item.key) {
		case "tarife":
			return (
				<Link to="/tarife" {...common}>
					<item.Icon aria-hidden="true" className="size-4" />
					{item.label}
				</Link>
			);
		case "yazilar":
			return (
				<Link to="/yazilar" search={{}} {...common}>
					<item.Icon aria-hidden="true" className="size-4" />
					{item.label}
				</Link>
			);
		default:
			return (
				<Link to="/hakkinda" {...common}>
					<item.Icon aria-hidden="true" className="size-4" />
					{item.label}
				</Link>
			);
	}
}
