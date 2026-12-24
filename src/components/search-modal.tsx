/** The header's search: a modal with live Öneri, also on Ctrl/⌘+K. */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import {
	type KeyboardEvent,
	type MouseEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	Command,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "#/components/ui/command";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "#/components/ui/dialog";
import { useDebounced } from "#/hooks/use-debounced";
import { searchQuery } from "#/lib/api/queries";
import type { components } from "#/lib/api/schema.gen";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { roleOf } from "#/lib/recent";
import { browserRecents, recentPageQuery } from "#/lib/recents";
import {
	isSearchShortcut,
	MAX_QUERY_LENGTH,
	MIN_SUGGEST_LENGTH,
	type SuggestionView,
	suggestionView,
} from "#/lib/search";
import { useSession } from "#/lib/session";
import { formatCode } from "#/lib/tariff";
import { codeName } from "#/lib/titles";

type Result = components["schemas"]["SearchResult"];

/** Long enough that typing does not send a request per keystroke. */
const DEBOUNCE = 250;
const RECENT_LIMIT = 5;
/** No entry is highlighted. Not empty: cmdk would then pick one itself. */
const NONE = "none";

/**
 * Listens for the shortcut wherever it is mounted, except under /yonetim.
 * The icon is a link to /ara, which is all it does before hydration.
 */
export function SearchModal({ icon }: { icon: boolean }) {
	const location = useRouterState({ select: (state) => state.location });
	const allowed = !/^\/yonetim(\/|$)/.test(location.pathname);
	const [open, setOpen] = useState(false);
	const opener = useRef<HTMLElement | null>(null);

	// A new page is a closed modal.
	// biome-ignore lint/correctness/useExhaustiveDependencies: closes on navigation
	useEffect(() => setOpen(false), [location.href]);

	function show() {
		opener.current = document.activeElement as HTMLElement | null;
		setOpen(true);
	}

	useEffect(() => {
		if (!allowed) return;
		const listen = (event: globalThis.KeyboardEvent) => {
			if (!isSearchShortcut(event)) return;
			// The browser's own search bar.
			event.preventDefault();
			// Held down, or already open: the opener stays what it was.
			if (event.repeat || document.querySelector("[role=dialog]")) return;
			opener.current = document.activeElement as HTMLElement | null;
			setOpen(true);
		};
		window.addEventListener("keydown", listen);
		return () => window.removeEventListener("keydown", listen);
	}, [allowed]);

	function click(event: MouseEvent) {
		const elsewhere =
			event.button !== 0 ||
			event.ctrlKey ||
			event.metaKey ||
			event.shiftKey ||
			event.altKey;
		if (!allowed || elsewhere) return;
		event.preventDefault();
		show();
	}

	return (
		<>
			{/* Outside the link: its visible text would have to be in its name. */}
			{icon && allowed && (
				<span
					aria-hidden="true"
					className="hidden font-mono text-xs text-muted-foreground lg:inline"
				>
					{messages.search.modal.shortcut}
				</span>
			)}
			{icon && (
				<Link
					to="/ara"
					aria-label={messages.search.label}
					onClick={click}
					className="flex size-9 items-center justify-center rounded-md border border-input outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
				>
					<Search aria-hidden="true" className="size-5" />
				</Link>
			)}
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent
					// To the box, not to the close button, which comes first.
					onOpenAutoFocus={(event) => {
						event.preventDefault();
						const content = event.currentTarget as HTMLElement;
						content.querySelector("input")?.focus();
					}}
					// Opened without a Radix trigger, so it cannot find its way back.
					onCloseAutoFocus={(event) => {
						event.preventDefault();
						opener.current?.focus();
					}}
				>
					<div className="flex items-center justify-between gap-4 border-b px-4 py-3">
						<DialogTitle className="font-bold">
							{messages.search.label}
						</DialogTitle>
						<DialogClose className="flex size-9 items-center justify-center rounded-md border border-input outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50">
							<X aria-hidden="true" className="size-5" />
							<span className="sr-only">{messages.search.modal.close}</span>
						</DialogClose>
					</div>
					<DialogDescription className="sr-only">
						{messages.search.modal.description}
					</DialogDescription>
					<Suggestions close={() => setOpen(false)} />
				</DialogContent>
			</Dialog>
		</>
	);
}

/** The box and what is under it. Mounted only while the modal is open. */
function Suggestions({ close }: { close: () => void }) {
	const navigate = useNavigate();
	const [text, setText] = useState("");
	const [active, setActive] = useState(NONE);
	// cmdk also highlights entries on its own. Only a key press or a click may.
	const chosen = useRef(false);
	// cmdk does not keep the box's aria-activedescendant when it is controlled.
	const list = useRef<HTMLDivElement>(null);
	const [activeId, setActiveId] = useState<string>();
	useEffect(() => {
		const entries = list.current?.querySelectorAll("[cmdk-item]") ?? [];
		const entry = [...entries].find(
			(item) => item.getAttribute("data-value") === active,
		);
		setActiveId(entry?.id);
	}, [active]);

	const typed = text.trim();
	const term = useDebounced(typed, DEBOUNCE);
	const query = useQuery({
		...searchQuery(term, 1),
		enabled: term.length >= MIN_SUGGEST_LENGTH,
		placeholderData: keepPreviousData,
		retry: false,
		// "Search is down" must not be remembered.
		staleTime: (current) => (current.state.data === null ? 0 : 5 * 60 * 1000),
	});
	const view = suggestionView<Result>(text, {
		data: query.data,
		isError: query.isError,
		stale: term !== typed || query.isPlaceholderData,
	});
	const recents = useRecents(view.kind === "before");

	function go(to: () => Promise<void>) {
		close();
		void to();
	}
	const searchAll = () =>
		go(() => navigate({ to: "/ara", search: { q: text } }));
	const openCode = (code: string) =>
		go(() => navigate({ to: "/tarife/$kod", params: { kod: code } }));

	function keyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.nativeEvent.isComposing) return;
		// They move the caret in the box, not the highlight.
		if (event.key === "Home" || event.key === "End") event.stopPropagation();
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			chosen.current = true;
			// cmdk handles the press after this, within the same event.
			setTimeout(() => {
				chosen.current = false;
			});
		}
		if (event.key === "Enter" && active === NONE) {
			event.preventDefault();
			if (typed) searchAll();
		}
	}

	return (
		<Command
			shouldFilter={false}
			vimBindings={false}
			disablePointerSelection
			loop
			label={messages.search.label}
			value={active}
			onValueChange={(value) => setActive(chosen.current ? value : NONE)}
		>
			<div className="border-b p-3">
				{/* cmdk picks the first entry whenever its own search changes, so it
				is given a constant one; the input holds the text itself. */}
				<CommandInput value="" asChild>
					<input
						type="search"
						value={text}
						maxLength={MAX_QUERY_LENGTH}
						placeholder={messages.search.placeholder}
						className="h-11 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
						onChange={(event) => {
							setText(event.target.value);
							setActive(NONE);
						}}
						onKeyDown={keyDown}
						aria-activedescendant={activeId}
					/>
				</CommandInput>
			</div>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<Status view={view} hint={recents.length === 0} close={close} />
				{/* Always there, so that the box's aria-controls holds. */}
				<CommandList ref={list} label={messages.search.modal.suggestions}>
					{view.kind === "before" && recents.length > 0 && (
						<CommandGroup heading={messages.search.modal.recents}>
							{recents.map(({ code, name }) => (
								<CommandItem
									key={code}
									value={`recent-${code}`}
									onSelect={() => openCode(code)}
								>
									<span className="font-mono">{formatCode(code)}</span>{" "}
									{codeName(code, name)}
								</CommandItem>
							))}
						</CommandGroup>
					)}
					{view.kind === "results" && (
						<CommandGroup>
							{view.results.map((result) => (
								<CommandItem
									key={`${result.level}-${result.code}`}
									value={`${result.level}-${result.code}`}
									onSelect={() =>
										result.level === "section"
											? go(() =>
													navigate({
														to: "/bolum/$no",
														params: { no: result.code },
													}),
												)
											: openCode(result.code)
									}
								>
									<Suggestion result={result} />
								</CommandItem>
							))}
							<CommandItem
								value="all"
								onSelect={searchAll}
								className="font-semibold underline underline-offset-4"
							>
								{messages.search.modal.all}
							</CommandItem>
						</CommandGroup>
					)}
				</CommandList>
			</div>
		</Command>
	);
}

/** What there is to say about the list, or instead of it. */
function Status({
	view,
	hint,
	close,
}: {
	view: SuggestionView<Result>;
	hint: boolean;
	close: () => void;
}) {
	const said = {
		before: hint && messages.search.prompt,
		waiting: messages.search.modal.waiting,
		none: messages.search.noResults,
		down: messages.search.unavailable,
		results: view.kind === "results" && view.similar && messages.search.similar,
	}[view.kind];

	// One live region that stays, so that what appears in it is announced.
	return (
		<output className={said ? "block p-4 text-sm font-medium" : "block"}>
			{said}
			{view.kind === "none" && (
				<>
					{" "}
					<Link to="/tarife" onClick={close} className="underline">
						{messages.search.modal.browse}
					</Link>
				</>
			)}
		</output>
	);
}

/** A level badge, the Kod and name, and the ancestor path. */
function Suggestion({ result }: { result: Result }) {
	const { code, level, name, path } = result;
	return (
		<>
			<span className="mr-2 rounded-sm bg-copy-blue px-1.5 py-0.5 text-xs font-bold tracking-wide uppercase">
				{messages.search.levels[level]}
			</span>
			<span className="font-mono">{formatCode(code)}</span> {name}
			{path && (
				<span className="mt-1 block text-xs text-muted-foreground">{path}</span>
			)}
		</>
	);
}

/** The last Son Ziyaretler: none while membership is off or they are unread. */
function useRecents(wanted: boolean): { code: string; name: string }[] {
	const { data: membership } = useQuery(membershipQuery());
	const { session } = useSession();
	const role = membership ? roleOf(session?.status) : undefined;
	const email = session?.status === "authenticated" ? session.email : "";

	const member = useQuery({
		...recentPageQuery(email, 1),
		enabled: wanted && role === "member",
		retry: false,
	});

	// Kept in this browser alone: nothing is asked for.
	if (role === "visitor") {
		return browserRecents().visitorVisits().slice(0, RECENT_LIMIT);
	}
	if (role !== "member" || member.data?.status !== "ok") return [];
	return member.data.data.results
		.filter((record) => record.found)
		.slice(0, RECENT_LIMIT);
}
