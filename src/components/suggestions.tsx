/** Live Öneri under a search box, the same in the modal and on the landing page. */
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import {
	Command,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "#/components/ui/command";
import { useDebounced } from "#/hooks/use-debounced";
import { searchQuery } from "#/lib/api/queries";
import type { components } from "#/lib/api/schema.gen";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { roleOf } from "#/lib/recent";
import { browserRecents, recentPageQuery } from "#/lib/recents";
import {
	MAX_QUERY_LENGTH,
	MIN_SUGGEST_LENGTH,
	type SuggestionView,
	suggestionView,
} from "#/lib/search";
import { useSession } from "#/lib/session";
import { formatCode } from "#/lib/tariff";
import { codeName } from "#/lib/titles";
import { cn } from "#/lib/utils";

type Result = components["schemas"]["SearchResult"];

/** Long enough that typing does not send a request per keystroke. */
const DEBOUNCE = 250;
const RECENT_LIMIT = 5;
/** No entry is highlighted. Not empty: cmdk would then pick one itself. */
const NONE = "none";

/**
 * The box and what is under it: in the modal, or on the landing page, where
 * it is given a `label` and the list drops down over the page. There it is a
 * plain GET form to /ara until hydrated, and without JavaScript.
 */
export function Suggestions({
	close,
	label,
}: {
	/** The modal closes itself on the way to another page. */
	close?: () => void;
	label?: string;
}) {
	const inline = label !== undefined;
	const id = useId();
	const input = useRef<HTMLInputElement>(null);
	const [mounted, setMounted] = useState(false);
	const [focused, setFocused] = useState(false);
	const [dismissed, setDismissed] = useState(false);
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

	useEffect(() => {
		setMounted(true);
		// Typed before hydration.
		if (input.current?.value) setText(input.current.value);
	}, []);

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
	// The landing page offers nothing before there is something to suggest.
	const recents = useRecents(!inline && view.kind === "before");
	const open = !inline || (focused && !dismissed && view.kind !== "before");

	function dismiss() {
		setDismissed(true);
		setActive(NONE);
	}
	function go(to: () => Promise<void>) {
		close?.();
		dismiss();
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
		if (event.key === "Escape" && inline && open) {
			// Else a search box empties itself.
			event.preventDefault();
			dismiss();
		}
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			if (!open) {
				// Back with nothing picked; no highlight moves out of sight.
				event.stopPropagation();
				if (event.key === "ArrowDown") setDismissed(false);
				return;
			}
			chosen.current = true;
			// cmdk handles the press after this, within the same event.
			setTimeout(() => {
				chosen.current = false;
			});
		}
		if (event.key === "Enter" && active === NONE) {
			// Kept from cmdk, so that the form is submitted.
			if (inline) return event.stopPropagation();
			event.preventDefault();
			if (typed) searchAll();
		}
	}

	const field = (
		// cmdk picks the first entry whenever its own search changes, so it is
		// given a constant one; the input holds the text itself.
		<CommandInput value="" asChild>
			<input
				ref={input}
				type="search"
				name="q"
				value={text}
				maxLength={MAX_QUERY_LENGTH}
				placeholder={messages.search.placeholder}
				className={cn(
					"w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
					inline ? "h-12 pl-11" : "h-11",
				)}
				onChange={(event) => {
					setText(event.target.value);
					setActive(NONE);
					setDismissed(false);
				}}
				onKeyDown={keyDown}
				aria-activedescendant={activeId}
				// Before hydration there is no list to point at.
				{...(inline && !mounted && { "aria-controls": undefined })}
				{...(inline && {
					id,
					required: true,
					// Named by the label that is shown, and a combobox only once
					// there is something to open.
					"aria-labelledby": undefined,
					"aria-expanded": mounted ? open : undefined,
					role: mounted ? "combobox" : undefined,
					"aria-autocomplete": mounted ? "list" : undefined,
				})}
			/>
		</CommandInput>
	);

	const command = (
		<Command
			className={cn(inline && "relative")}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) {
					setFocused(false);
				}
			}}
			onFocus={() => setFocused(true)}
			shouldFilter={false}
			vimBindings={false}
			disablePointerSelection
			loop
			label={messages.search.label}
			value={active}
			onValueChange={(value) => setActive(chosen.current ? value : NONE)}
		>
			{inline ? (
				<form
					method="get"
					action="/ara"
					onSubmit={(event) => {
						event.preventDefault();
						if (typed) searchAll();
					}}
				>
					<label htmlFor={id} className="mb-2 block font-semibold">
						{label}
					</label>
					<div className="relative">
						<Search
							aria-hidden="true"
							className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
						/>
						{field}
					</div>
				</form>
			) : (
				<div className="border-b p-3">{field}</div>
			)}
			<div
				hidden={!open}
				className={cn(
					"min-h-0 flex-1 overflow-y-auto",
					inline &&
						"absolute inset-x-0 top-full z-30 mt-1 max-h-[60vh] rounded-md border border-input bg-card shadow-lg",
				)}
			>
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

	return inline ? <search aria-label={label}>{command}</search> : command;
}

/** What there is to say about the list, or instead of it. */
function Status({
	view,
	hint,
	close,
}: {
	view: SuggestionView<Result>;
	hint: boolean;
	close?: () => void;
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
