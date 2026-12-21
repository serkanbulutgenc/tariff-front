import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState } from "@tanstack/react-router";
import { AccountNav } from "#/components/account-nav";
import { SearchForm } from "#/components/search-form";
import { messages } from "#/lib/messages";
import { yaziEnabledQuery } from "#/lib/public-yazi";
import { parseSearchParams } from "#/lib/search";
import { parseTheme, type Theme } from "#/lib/theme";
import { chooseTheme } from "#/lib/theme-store";

/** The header of every page. */
export function SiteHeader({ theme }: { theme: Theme | null }) {
	// On the search page the box shows what was searched for.
	const query = useRouterState({
		select: ({ location }) =>
			location.pathname === "/ara"
				? parseSearchParams(location.search).q
				: undefined,
	});

	// Nothing at all while YAZI_ENABLED is off.
	const { data: yazilar } = useQuery(yaziEnabledQuery());

	return (
		<header className="border-b">
			<div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
				<Link to="/" className="font-semibold">
					{messages.app.title}
				</Link>
				{yazilar && (
					<Link to="/yazilar" search={{}} className="underline">
						{messages.yazilar.navLabel}
					</Link>
				)}
				<AccountNav />
				<label className="flex items-center gap-2 text-sm">
					{messages.theme.label}
					<select
						className="h-9 rounded-md border border-input bg-background px-2"
						defaultValue={theme ?? "system"}
						onChange={(event) => chooseTheme(parseTheme(event.target.value))}
					>
						<option value="system">{messages.theme.system}</option>
						<option value="light">{messages.theme.light}</option>
						<option value="dark">{messages.theme.dark}</option>
					</select>
				</label>
				{/* A row of its own, so that it has room on a narrow screen. */}
				<div className="w-full">
					<SearchForm defaultValue={query} />
				</div>
			</div>
		</header>
	);
}
