import { Link, useRouterState } from "@tanstack/react-router";
import { AccountMenu } from "#/components/account-menu";
import { SearchForm } from "#/components/search-form";
import { ThemeSelect } from "#/components/theme-select";
import { messages } from "#/lib/messages";
import { parseSearchParams } from "#/lib/search";
import type { Theme } from "#/lib/theme";

const navLink =
	"rounded-md px-2 py-1.5 text-sm font-semibold underline-offset-8 hover:underline aria-[current=page]:underline";

/** The header of every page. */
export function SiteHeader({ theme }: { theme: Theme | null }) {
	// On the search page the box shows what was searched for.
	const query = useRouterState({
		select: ({ location }) =>
			location.pathname === "/ara"
				? parseSearchParams(location.search).q
				: undefined,
	});

	return (
		<header className="border-b border-input bg-card">
			<div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-8">
				<Link to="/" className="flex items-center gap-2 text-lg font-extrabold">
					<span className="comb text-sm" aria-hidden="true">
						<span>GT</span>
						<span>İP</span>
					</span>
					{messages.app.title}
				</Link>
				<nav aria-label={messages.nav.main} className="flex gap-1">
					<Link to="/yazilar" className={navLink}>
						{messages.nav.posts}
					</Link>
					<Link to="/hakkinda" className={navLink}>
						{messages.nav.about}
					</Link>
				</nav>
				<div className="ml-auto flex flex-wrap items-center gap-3">
					<div className="hidden sm:block">
						<ThemeSelect theme={theme} />
					</div>
					<AccountMenu />
				</div>
				{/* A row of its own, so that it has room on a narrow screen. */}
				<div className="w-full lg:order-last">
					<SearchForm defaultValue={query} />
				</div>
			</div>
		</header>
	);
}
