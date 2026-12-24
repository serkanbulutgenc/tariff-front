/** The header's search: a modal with live Öneri, also on Ctrl/⌘+K. */
import { Link, useRouterState } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { Suggestions } from "#/components/suggestions";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "#/components/ui/dialog";
import { messages } from "#/lib/messages";
import { isSearchShortcut } from "#/lib/search";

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
