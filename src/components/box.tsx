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
	as: Heading = "h2",
}: {
	/** The page's own title is an h1; every other sheet is an h2. */
	as?: "h1" | "h2";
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
				<Heading
					id={id}
					className="text-xs font-bold tracking-[0.06em] uppercase"
				>
					{label}
				</Heading>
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
	tone,
}: {
	code: string;
	className?: string;
	/** "ink" fills the cells, for a code on a tinted header. */
	tone?: "ink";
}) {
	const groups = formatCode(code).split(".");
	return (
		<span
			className={cn("comb", className)}
			data-tone={tone}
			title={formatCode(code)}
		>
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

/** A native select that looks like the other form cells. */
export const selectClass =
	"h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export const labelClass = "mb-1 block text-sm font-semibold";

export const pageClass = "mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8";

export const linkClass =
	"underline decoration-input underline-offset-4 hover:decoration-current";

/** Reading and list pages: the same width as the header. */
export const pageNarrowClass = pageClass;

/** A single form, centered on the page. */
export const pageFormClass = "mx-auto w-full max-w-md px-4 py-8 sm:py-14";

/** The profile: a little wider than a form, for its tabs. */
export const pageAccountClass =
	"mx-auto w-full max-w-2xl px-4 py-6 sm:px-8 sm:py-10";

/**
 * A form cell: a hairline box with its small-caps label in the top-left
 * corner and the control inside, as on a declaration form.
 */
export function Field({
	label,
	htmlFor,
	hint,
	children,
}: {
	label: ReactNode;
	htmlFor: string;
	hint?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div>
			<div className="field">
				<label htmlFor={htmlFor}>{label}</label>
				{children}
			</div>
			{hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
		</div>
	);
}
