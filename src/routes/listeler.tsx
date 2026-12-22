import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type FormEvent, useEffect, useId, useState } from "react";
import { Field, pageNarrowClass, Sheet } from "#/components/box";
import { MissingBanner, SavedRecordRow } from "#/components/saved-records";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	browserLists,
	entriesQuery,
	listsKey,
	listsQuery,
	MAX_LIST_NAME,
	MAX_NOTE,
	type SavedList,
} from "#/lib/lists";
import type { MeResult, SavedRecord } from "#/lib/me";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { roleOf } from "#/lib/recent";
import { pageCount, parseSearchParams } from "#/lib/search";
import { pageHead } from "#/lib/seo";
import { sessionKey, useSession } from "#/lib/session";
import { formatCode } from "#/lib/tariff";

/** `liste` opens one Liste; `sayfa` pages its entries. */
type Search = { liste?: string; sayfa?: number };

export const Route = createFileRoute("/listeler")({
	validateSearch: (search: Record<string, unknown>): Search => ({
		liste: typeof search.liste === "string" ? search.liste : undefined,
		sayfa: parseSearchParams(search).sayfa,
	}),
	loader: async ({ context }) => {
		if (!(await context.queryClient.ensureQueryData(membershipQuery()))) {
			throw notFound();
		}
	},
	head: () =>
		pageHead({
			title: `${messages.lists.heading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: ListsPage,
});

function ListsPage() {
	const { session } = useSession();
	const { liste, sayfa = 1 } = Route.useSearch();

	return (
		<main className={pageNarrowClass}>
			<Sheet id="page-heading" label={messages.lists.heading} as="h1">
				{session?.status === "authenticated" ? (
					// Keyed: what was said about one Liste is not said about the next.
					<Lists
						key={liste ?? ""}
						email={session.email}
						listId={liste}
						page={sayfa}
					/>
				) : roleOf(session?.status) === "visitor" ? (
					<p className="mt-4">
						{messages.lists.invite}{" "}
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
						{messages.lists.unavailable}
					</p>
				) : null}
			</Sheet>
		</main>
	);
}

/** Sends one change and reads everything again; true if it was made. */
type Run = (change: () => Promise<MeResult<unknown>>) => Promise<boolean>;

function useChanges(email: string) {
	const queryClient = useQueryClient();
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState("");

	const run: Run = async (change) => {
		setBusy(true);
		setProblem("");
		const result = await change();
		if (result.status === "limit") setProblem(result.message);
		if (result.status === "error") setProblem(messages.lists.failed);
		// An ended Oturum shows up in the refetch.
		await queryClient.invalidateQueries({ queryKey: listsKey(email) });
		setBusy(false);
		return result.status === "ok";
	};

	return { busy, problem, run };
}

function Lists({
	email,
	listId,
	page,
}: {
	email: string;
	listId?: string;
	page: number;
}) {
	const queryClient = useQueryClient();
	const { data: result, refetch } = useQuery(listsQuery(email));
	const changes = useChanges(email);
	const ended = result?.status === "anonymous";

	useEffect(() => {
		if (ended) queryClient.invalidateQueries({ queryKey: sessionKey });
	}, [ended, queryClient]);

	if (result?.status === "error") return <Unavailable retry={refetch} />;
	if (result?.status !== "ok") return null;

	const { data } = result;
	const open = data.results.find((list) => list.id === listId);

	return (
		<>
			{changes.problem && (
				<p className="mt-4 text-sm font-medium" role="alert">
					{changes.problem}
				</p>
			)}
			{listId === undefined ? (
				<Overview
					lists={data.results}
					missing={data.missing_count}
					{...changes}
				/>
			) : (
				<>
					<p className="mt-4">
						<Link to="/listeler" search={{}} className="underline">
							{messages.lists.all}
						</Link>
					</p>
					{open ? (
						<OpenList email={email} list={open} page={page} {...changes} />
					) : (
						<p className="mt-4">{messages.lists.notFound}</p>
					)}
				</>
			)}
		</>
	);
}

function Unavailable({ retry }: { retry: () => void }) {
	return (
		<p className="mt-4" role="alert">
			{messages.lists.unavailable}{" "}
			<button type="button" className="underline" onClick={() => retry()}>
				{messages.error.retry}
			</button>
		</p>
	);
}

/** One labelled text field with its button. */
function TextForm({
	label,
	submit,
	initial = "",
	maxLength,
	required,
	busy,
	onSubmit,
}: {
	label: string;
	submit: string;
	initial?: string;
	maxLength: number;
	required?: boolean;
	busy: boolean;
	onSubmit: (value: string) => Promise<boolean>;
}) {
	const [value, setValue] = useState(initial);
	const id = useId();

	async function send(event: FormEvent) {
		event.preventDefault();
		const text = value.trim();
		if (required && !text) return;
		if (await onSubmit(text)) setValue(initial && text);
	}

	return (
		<form className="mt-2 flex items-end gap-2" onSubmit={send}>
			<div className="min-w-0 flex-1">
				<Field label={label} htmlFor={id}>
					<Input
						id={id}
						className="mt-1"
						value={value}
						maxLength={maxLength}
						required={required}
						onChange={(event) => setValue(event.target.value)}
					/>
				</Field>
			</div>
			<Button type="submit" variant="outline" disabled={busy}>
				{submit}
			</Button>
		</form>
	);
}

function Overview({
	lists,
	missing,
	busy,
	run,
}: {
	lists: SavedList[];
	missing: number;
	busy: boolean;
	run: Run;
}) {
	return (
		<>
			<MissingBanner count={missing} />
			<TextForm
				label={messages.lists.newName}
				submit={messages.lists.create}
				maxLength={MAX_LIST_NAME}
				required
				busy={busy}
				onSubmit={(name) => run(() => browserLists().create(name))}
			/>
			{lists.length === 0 ? (
				<p className="mt-4">{messages.lists.empty}</p>
			) : (
				<ul className="mt-6 space-y-3" aria-label={messages.lists.heading}>
					{lists.map((list) => (
						<li key={list.id}>
							<Link
								to="/listeler"
								search={{ liste: list.id }}
								className="break-words underline"
							>
								{list.name}
							</Link>{" "}
							<span className="text-sm text-muted-foreground">
								({list.entry_count} {messages.lists.entries})
							</span>
						</li>
					))}
				</ul>
			)}
		</>
	);
}

function OpenList({
	email,
	list,
	page,
	busy,
	run,
}: {
	email: string;
	list: SavedList;
	page: number;
	busy: boolean;
	run: Run;
}) {
	const navigate = Route.useNavigate();
	const { data: result, refetch } = useQuery(
		entriesQuery(email, list.id, page),
	);
	const [confirming, setConfirming] = useState(false);
	const data = result?.status === "ok" ? result.data : undefined;
	// The last row of the last page was removed.
	const past = page > 1 && data?.results.length === 0;

	useEffect(() => {
		if (!past || !data) return;
		const last = pageCount(data.count, data.page_size);
		navigate({
			search: { liste: list.id, sayfa: last > 1 ? last : undefined },
			replace: true,
		});
	}, [past, data, list.id, navigate]);

	async function remove() {
		if (await run(() => browserLists().remove(list.id))) {
			await navigate({ search: {} });
		}
	}

	const pages = data ? pageCount(data.count, data.page_size) : 1;

	return (
		<>
			<h2 className="mt-4 break-words text-xl font-semibold">{list.name}</h2>
			<TextForm
				label={messages.lists.name}
				submit={messages.lists.rename}
				initial={list.name}
				maxLength={MAX_LIST_NAME}
				required
				busy={busy}
				onSubmit={(name) => run(() => browserLists().rename(list.id, name))}
			/>
			<div className="mt-2 flex flex-wrap items-center gap-2">
				{confirming ? (
					<>
						<span className="text-sm">{messages.lists.confirmRemove}</span>
						<Button
							type="button"
							variant="destructive"
							size="sm"
							disabled={busy}
							onClick={remove}
						>
							{messages.lists.confirm}
						</Button>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => setConfirming(false)}
						>
							{messages.account.cancel}
						</Button>
					</>
				) : (
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => setConfirming(true)}
					>
						{messages.lists.remove}
					</Button>
				)}
			</div>
			{result?.status === "error" && <Unavailable retry={refetch} />}
			{data?.count === 0 && <p className="mt-4">{messages.lists.emptyList}</p>}
			{data && data.count > 0 && (
				<>
					<p className="mt-4 text-sm text-muted-foreground">
						{messages.tariff.edition}: {data.edition}
					</p>
					<MissingBanner count={data.missing_count} />
					<ol className="mt-4 space-y-6" aria-label={list.name}>
						{data.results.map((record, index) => (
							<li key={record.code}>
								<Entry
									record={record}
									edition={data.edition}
									listId={list.id}
									position={(page - 1) * data.page_size + index}
									count={data.count}
									busy={busy}
									run={run}
								/>
							</li>
						))}
					</ol>
				</>
			)}
			{pages > 1 && (
				<nav
					className="mt-8 flex items-center justify-between gap-4"
					aria-label={messages.search.pagination}
				>
					{page > 1 ? (
						<Link
							to="/listeler"
							search={{
								liste: list.id,
								sayfa: page > 2 ? page - 1 : undefined,
							}}
							className="underline"
						>
							{messages.search.previous}
						</Link>
					) : (
						<span />
					)}
					<span className="text-sm">
						{messages.search.page} {page} / {pages}
					</span>
					{page < pages ? (
						<Link
							to="/listeler"
							search={{ liste: list.id, sayfa: page + 1 }}
							className="underline"
						>
							{messages.search.next}
						</Link>
					) : (
						<span />
					)}
				</nav>
			)}
		</>
	);
}

function Entry({
	record,
	edition,
	listId,
	position,
	count,
	busy,
	run,
}: {
	record: SavedRecord;
	edition: number;
	listId: string;
	/** In the whole Liste, from 0. */
	position: number;
	count: number;
	busy: boolean;
	run: Run;
}) {
	const code = formatCode(record.code);
	const move = (to: number) =>
		run(() => browserLists().change(listId, record.code, { position: to }));

	return (
		<>
			<SavedRecordRow record={record} edition={edition}>
				<div className="flex gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={busy || position === 0}
						aria-label={`${code} ${messages.lists.upCode}`}
						onClick={() => move(position - 1)}
					>
						{messages.lists.up}
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={busy || position === count - 1}
						aria-label={`${code} ${messages.lists.downCode}`}
						onClick={() => move(position + 1)}
					>
						{messages.lists.down}
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={busy}
						aria-label={`${code} ${messages.lists.removeCode}`}
						onClick={() =>
							run(() => browserLists().removeEntry(listId, record.code))
						}
					>
						{messages.favorites.remove}
					</Button>
				</div>
			</SavedRecordRow>
			{/* Keyed: a note changed elsewhere replaces the field's text. */}
			<TextForm
				key={record.note ?? ""}
				label={`${code} ${messages.lists.note}`}
				submit={messages.lists.saveNote}
				initial={record.note ?? ""}
				maxLength={MAX_NOTE}
				busy={busy}
				onSubmit={(note) =>
					run(() => browserLists().change(listId, record.code, { note }))
				}
			/>
		</>
	);
}
