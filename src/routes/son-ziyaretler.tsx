import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { pageNarrowClass, Sheet } from "#/components/box";
import { MissingBanner, SavedRecordRow } from "#/components/saved-records";
import { Button } from "#/components/ui/button";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { roleOf, VISITOR_RECENTS_ENABLED, type Visit } from "#/lib/recent";
import { browserRecents, recentKey, recentPageQuery } from "#/lib/recents";
import { pageCount, parseSearchParams } from "#/lib/search";
import { pageHead } from "#/lib/seo";
import { sessionKey, useSession } from "#/lib/session";
import { visitorRecords } from "#/lib/visitor-records";

export const Route = createFileRoute("/son-ziyaretler")({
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
			title: `${messages.recent.heading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: RecentPage,
});

function RecentPage() {
	const { session } = useSession();
	const { sayfa = 1 } = Route.useSearch();

	return (
		<main className={pageNarrowClass}>
			<Sheet id="page-heading" label={messages.recent.heading} as="h1">
				{session?.status === "authenticated" ? (
					<MemberRecents email={session.email} page={sayfa} />
				) : roleOf(session?.status) === "visitor" ? (
					<VisitorRecents />
				) : session ? (
					<p className="mt-4" role="alert">
						{messages.recent.unavailable}
					</p>
				) : null}
			</Sheet>
		</main>
	);
}

/** Read from this browser alone; mounted only after hydration. */
function VisitorRecents() {
	const [visits, setVisits] = useState<Visit[]>();
	useEffect(() => setVisits(browserRecents().visitorVisits()), []);
	// Until it answers, and if it cannot, the list is shown as it was kept.
	const { data: checked } = useQuery({
		queryKey: ["visitor-recents", visits],
		queryFn: () =>
			visitorRecords(
				{
					baseUrl: window.location.origin,
					fetch: (request) => window.fetch(request),
				},
				visits ?? [],
			),
		enabled: !!visits?.length,
		staleTime: 0,
	});

	const links = (
		<>
			<Link to="/kayit" className="underline">
				{messages.auth.signup}
			</Link>
			{" · "}
			<Link to="/giris" className="underline">
				{messages.auth.login}
			</Link>
		</>
	);

	if (!VISITOR_RECENTS_ENABLED) {
		return (
			<p className="mt-4">
				{messages.recent.invite} {links}
			</p>
		);
	}
	if (!visits) return null;

	return (
		<>
			<p className="mt-4 text-sm text-muted-foreground">
				{messages.recent.browserOnly} {links}
			</p>
			{visits.length === 0 ? (
				<p className="mt-4">{messages.recent.empty}</p>
			) : (
				<>
					<MissingBanner count={checked?.missing ?? 0} />
					<ClearButton
						onClick={() => {
							browserRecents().forgetVisitor();
							setVisits([]);
						}}
					/>
					<ul className="mt-4 space-y-4" aria-label={messages.recent.heading}>
						{(
							checked?.records ??
							visits.map((visit) => ({ ...visit, found: true }))
						).map((record) => (
							<li key={record.code}>
								{/* The edition is shown only of a Kod it lacks. */}
								<SavedRecordRow
									record={record}
									edition={checked?.edition ?? 0}
								/>
							</li>
						))}
					</ul>
				</>
			)}
		</>
	);
}

function MemberRecents({ email, page }: { email: string; page: number }) {
	const queryClient = useQueryClient();
	const navigate = Route.useNavigate();
	const { data: result, refetch } = useQuery(recentPageQuery(email, page));
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const data = result?.status === "ok" ? result.data : undefined;
	const ended = result?.status === "anonymous";
	// The list shrank since this page was linked to.
	const past = page > 1 && data?.results.length === 0;

	useEffect(() => {
		if (ended) queryClient.invalidateQueries({ queryKey: sessionKey });
	}, [ended, queryClient]);
	useEffect(() => {
		if (past) navigate({ search: {}, replace: true });
	}, [past, navigate]);

	async function clear() {
		setBusy(true);
		setFailed(false);
		const cleared = await browserRecents().clear();
		if (cleared.status === "error") setFailed(true);
		// An ended Oturum shows up in the refetch.
		await queryClient.invalidateQueries({ queryKey: recentKey(email) });
		setBusy(false);
	}

	if (result?.status === "error") {
		return (
			<p className="mt-4" role="alert">
				{messages.recent.unavailable}{" "}
				<button type="button" className="underline" onClick={() => refetch()}>
					{messages.error.retry}
				</button>
			</p>
		);
	}
	if (!data) return null;
	if (data.count === 0) {
		return <p className="mt-4">{messages.recent.empty}</p>;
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
					{messages.recent.failed}
				</p>
			)}
			<ClearButton disabled={busy} onClick={clear} />
			<ul className="mt-4 space-y-4" aria-label={messages.recent.heading}>
				{data.results.map((record) => (
					<li key={record.code}>
						<SavedRecordRow record={record} edition={data.edition} />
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

function ClearButton({
	disabled,
	onClick,
}: {
	disabled?: boolean;
	onClick: () => void;
}) {
	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			className="mt-4"
			disabled={disabled}
			onClick={onClick}
		>
			{messages.recent.clear}
		</Button>
	);
}

function PageLink({ page, children }: { page: number; children: ReactNode }) {
	return (
		<Link
			to="/son-ziyaretler"
			search={{ sayfa: page > 1 ? page : undefined }}
			className="underline"
		>
			{children}
		</Link>
	);
}
