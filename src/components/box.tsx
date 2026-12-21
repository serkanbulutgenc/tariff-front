import type { ReactNode } from "react";
import { messages } from "#/lib/messages";
import { formatCode } from "#/lib/tariff";
import { cn } from "#/lib/utils";

/** The three copies of a declaration; each page area keeps its copy. */
export type Copy = "blue" | "green" | "pink";

/**
 * A boxed sheet with a label strip, as on a declaration form. The label is the
 * section's heading, so assistive tech reads the sheet as a named region.
 */
export function Sheet({
	id,
	label,
	copy = "blue",
	aside,
	children,
	className,
	bodyClassName,
}: {
	id: string;
	label: ReactNode;
	copy?: Copy;
	/** Right side of the label strip: a count, a button. */
	aside?: ReactNode;
	children: ReactNode;
	className?: string;
	bodyClassName?: string;
}) {
	return (
		<section
			className={cn("sheet", className)}
			data-copy={copy}
			aria-labelledby={id}
		>
			<div className="sheet-label">
				<h2 id={id} className="text-xs font-bold tracking-[0.06em] uppercase">
					{label}
				</h2>
				{aside}
			</div>
			<div className={cn("p-4 sm:p-5", bodyClassName)}>{children}</div>
		</section>
	);
}

/** A code in comb cells, one per dotted group. */
export function Comb({
	code,
	className,
}: {
	code: string;
	className?: string;
}) {
	const groups = formatCode(code).split(".");
	return (
		<span className={cn("comb", className)} title={formatCode(code)}>
			{groups.map((group, index) => (
				// Groups are fixed by position within one code.
				// biome-ignore lint/suspicious/noArrayIndexKey: positional cells
				<span key={`${index}-${group}`}>{group}</span>
			))}
		</span>
	);
}

export function Stamp({ className }: { className?: string }) {
	return <span className={cn("stamp", className)}>{messages.stamp}</span>;
}

/** Marks a page that runs on synthetic data, and says why. */
export function MockNote() {
	return (
		<p
			role="note"
			className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-dashed border-input bg-card px-3 py-2 text-sm text-muted-foreground"
		>
			<span className="rounded-sm border border-input px-1.5 py-0.5 text-xs font-bold tracking-wide text-foreground uppercase">
				{messages.mock.badge}
			</span>
			{messages.mock.note}
		</p>
	);
}

/** A native select that looks like the other form cells. */
export const selectClass =
	"h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export const labelClass = "mb-1 block text-sm font-semibold";

export const pageClass = "mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8";

export const linkClass =
	"underline decoration-input underline-offset-4 hover:decoration-current";
