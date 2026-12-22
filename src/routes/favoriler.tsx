import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { pageNarrowClass, Sheet } from "#/components/box";
import { MissingBanner, SavedRecordRow } from "#/components/saved-records";
import { Button } from "#/components/ui/button";
import {
	browserFavorites,
	favoritePageQuery,
	favoritesKey,
} from "#/lib/favorites";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { roleOf } from "#/lib/recent";
import { pageCount, parseSearchParams } from "#/lib/search";
import { pageHead } from "#/lib/seo";
import { sessionKey, useSession } from "#/lib/session";
import { formatCode } from "#/lib/tariff";

export const Route = createFileRoute("/favoriler")({
	validateSearch: (search: Record<string, unknown>): { sayfa?: number } => ({
		sayfa: parseSearchParams(search).sayfa,
	}),
	loader: async ({ context }) => {
		if (!(await context.queryClient.ensureQueryData(membershipQuery()))) {
			throw notFound();
		}
	},
	head: () =>
		pageHead({
			title: `${messages.favorites.heading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: FavoritesPage,
});

function FavoritesPage() {
	const { session } = useSession();
	const { sayfa = 1 } = Route.useSearch();

	return (
		<main className={pageNarrowClass}>
			<Sheet id="page-heading" label={messages.favorites.heading} as="h1">
				{session?.status === "authenticated" ? (
					<Favorites email={session.email} page={sayfa} />
				) : roleOf(session?.status) === "visitor" ? (
					<p className="mt-4">
						{messages.favorites.invite}{" "}
						<Link to="/kayit" className="underline">
							{messages.auth.signup}
						</Link>
						{" · "}
						<Link to="/giris" className="underline">
							{messages.auth.login}
						</Link>
					</p>
				) : session ? (
					<p className="mt-4" role="alert">
						{messages.favorites.unavailable}
					</p>
				) : null}
			</Sheet>
		</main>
	);
}

function Favorites({ email, page }: { email: string; page: number }) {
	const queryClient = useQueryClient();
	const navigate = Route.useNavigate();
	const { data: result, refetch } = useQuery(favoritePageQuery(email, page));
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const data = result?.status === "ok" ? result.data : undefined;
	const ended = result?.status === "anonymous";
	// The last row of the last page was removed.
	const past = page > 1 && data?.results.length === 0;

	useEffect(() => {
		if (ended) queryClient.invalidateQueries({ queryKey: sessionKey });
	}, [ended, queryClient]);
	useEffect(() => {
		if (!past || !data) return;
		const last = pageCount(data.count, data.page_size);
		navigate({ search: { sayfa: last > 1 ? last : undefined }, replace: true });
	}, [past, data, navigate]);

	async function remove(code: string) {
		setBusy(true);
		setFailed(false);
		const removed = await browserFavorites().remove(code);
		if (removed.status === "error") setFailed(true);
		// An ended Oturum shows up in the refetch.
		await queryClient.invalidateQueries({ queryKey: favoritesKey(email) });
		setBusy(false);
	}

	if (result?.status === "error") {
		return (
			<p className="mt-4" role="alert">
				{messages.favorites.unavailable}{" "}
				<button type="button" className="underline" onClick={() => refetch()}>
					{messages.error.retry}
				</button>
			</p>
		);
	}
	if (!data) return null;
	if (data.count === 0) {
		return <p className="mt-4">{messages.favorites.empty}</p>;
	}

	const pages = pageCount(data.count, data.page_size);
	return (
		<>
			<p className="mt-4 text-sm text-muted-foreground">
				{messages.tariff.edition}: {data.edition}
			</p>
			<MissingBanner count={data.missing_count} />
			{failed && (
				<p className="mt-4 text-sm font-medium" role="alert">
					{messages.favorites.failed}
				</p>
			)}
			<ul className="mt-4 space-y-4" aria-label={messages.favorites.heading}>
				{data.results.map((record) => (
					<li key={record.code}>
						<SavedRecordRow record={record} edition={data.edition}>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={busy}
								aria-label={`${formatCode(record.code)} ${messages.favorites.removeCode}`}
								onClick={() => remove(record.code)}
							>
								{messages.favorites.remove}
							</Button>
						</SavedRecordRow>
					</li>
				))}
			</ul>
			{pages > 1 && (
				<nav
					className="mt-8 flex items-center justify-between gap-4"
					aria-label={messages.search.pagination}
				>
					{page > 1 ? (
						<PageLink page={page - 1}>{messages.search.previous}</PageLink>
					) : (
						<span />
					)}
					<span className="text-sm">
						{messages.search.page} {page} / {pages}
					</span>
					{page < pages ? (
						<PageLink page={page + 1}>{messages.search.next}</PageLink>
					) : (
						<span />
					)}
				</nav>
			)}
		</>
	);
}

function PageLink({ page, children }: { page: number; children: ReactNode }) {
	return (
		<Link
			to="/favoriler"
			search={{ sayfa: page > 1 ? page : undefined }}
			className="underline"
		>
			{children}
		</Link>
	);
}
