/**
 * A mention turned into a link, with a card that says what it leads to.
 *
 * The link is a real one, in the server render too. A mouse or the keyboard
 * opens the card on the way to it. A finger cannot hover, so its first tap
 * opens the card instead, and the link in the card (or a second tap) goes.
 */
import {
	type PointerEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "#/components/ui/popover";
import { messages } from "#/lib/messages";
import { cn } from "#/lib/utils";

/** Long enough that passing over a line of codes opens nothing. */
const OPEN_DELAY = 250;
/** Long enough to reach the card from the link. */
const CLOSE_DELAY = 200;

export type AtifCard = { heading: string; parents?: string };

export function AtifLink({
	href,
	card,
	code = false,
	children,
}: {
	href: string;
	card: AtifCard;
	/** The text is a dotted Kod, set in the Kods' own face. */
	code?: boolean;
	children: ReactNode;
}) {
	const [open, setOpen] = useState(false);
	const anchor = useRef<HTMLAnchorElement>(null);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	/** A tap that must open the card and not follow the link. */
	const firstTap = useRef(false);

	const later = (next: boolean, delay: number) => {
		clearTimeout(timer.current);
		timer.current = setTimeout(() => setOpen(next), delay);
	};
	useEffect(() => () => clearTimeout(timer.current), []);

	const hover = (next: boolean) => (event: PointerEvent) => {
		if (event.pointerType === "mouse") {
			later(next, next ? OPEN_DELAY : CLOSE_DELAY);
		}
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverAnchor asChild>
				<a
					ref={anchor}
					href={href}
					data-atif=""
					// A tint of the blue copy, so that it stands out in running text.
					className={cn(
						"rounded-sm bg-copy-blue px-1 font-semibold text-primary underline underline-offset-2 hover:bg-primary hover:text-primary-foreground",
						code && "font-mono text-[0.95em] tabular-nums",
					)}
					onPointerEnter={hover(true)}
					onPointerLeave={hover(false)}
					onPointerDown={(event) => {
						firstTap.current = event.pointerType !== "mouse" && !open;
					}}
					onClick={(event) => {
						if (!firstTap.current) return;
						firstTap.current = false;
						event.preventDefault();
						setOpen(true);
					}}
					onFocus={(event) => {
						// Not for the focus a tap or a click gives.
						if (event.currentTarget.matches(":focus-visible")) setOpen(true);
					}}
					onBlur={() => later(false, CLOSE_DELAY)}
				>
					{children}
				</a>
			</PopoverAnchor>
			{open && (
				<PopoverContent
					aria-label={card.heading}
					// The focus stays on the link.
					onOpenAutoFocus={(event) => event.preventDefault()}
					onCloseAutoFocus={(event) => event.preventDefault()}
					onInteractOutside={(event) => {
						// The link is outside the card but is part of it.
						if (anchor.current?.contains(event.target as Node)) {
							event.preventDefault();
						}
					}}
					onPointerEnter={hover(true)}
					onPointerLeave={hover(false)}
					onFocus={() => clearTimeout(timer.current)}
				>
					<p className="font-semibold">{card.heading}</p>
					{card.parents && (
						<p className="mt-1 text-muted-foreground">{card.parents}</p>
					)}
					<a
						href={href}
						className="mt-2 inline-block font-semibold underline underline-offset-2"
					>
						{messages.atif.open}
					</a>
				</PopoverContent>
			)}
		</Popover>
	);
}
