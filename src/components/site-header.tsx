import { Link, useRouterState } from "@tanstack/react-router";
import { AccountMenu } from "#/components/account-menu";
import { SearchForm } from "#/components/search-form";
import { messages } from "#/lib/messages";
import { parseSearchParams } from "#/lib/search";
import { parseTheme, type Theme } from "#/lib/theme";
import { chooseTheme } from "#/lib/theme-store";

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
					<label className="flex items-center gap-2 text-sm">
						<span className="sr-only sm:not-sr-only">
							{messages.theme.label}
						</span>
						<select
							className="h-9 rounded-md border border-input bg-card px-2 text-sm"
							defaultValue={theme ?? "system"}
							onChange={(event) => chooseTheme(parseTheme(event.target.value))}
						>
							<option value="system">{messages.theme.system}</option>
							<option value="light">{messages.theme.light}</option>
							<option value="dark">{messages.theme.dark}</option>
						</select>
					</label>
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
