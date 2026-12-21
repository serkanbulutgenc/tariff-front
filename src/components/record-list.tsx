import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Comb } from "#/components/box";
import type { components } from "#/lib/api/schema.gen";
import { messages } from "#/lib/messages";

type Record = components["schemas"]["Record"];

/** A member's saved codes: the code, its name in this edition, an action. */
export function RecordRows({
	rows,
	action,
}: {
	rows: Record[];
	action?: (row: Record) => ReactNode;
}) {
	return (
		<ul className="divide-y divide-border">
			{rows.map((row) => (
				<li
					key={row.code}
					className="flex flex-wrap items-center justify-between gap-3 py-3"
				>
					<div className="min-w-0 flex-1">
						<Link
							to="/tarife/$kod"
							params={{ kod: row.code }}
							aria-label={row.code}
						>
							<Comb code={row.code} />
						</Link>
						<p className="mt-1 text-sm">
							{row.found ? row.name : messages.profile.missing}
						</p>
						{row.note && (
							<p className="text-sm text-muted-foreground">{row.note}</p>
						)}
					</div>
					{action?.(row)}
				</li>
			))}
		</ul>
	);
}

export function Pager({
	page,
	count,
	pageSize,
	onPage,
}: {
	page: number;
	count: number;
	pageSize: number;
	onPage: (page: number) => void;
}) {
	const pages = Math.max(1, Math.ceil(count / pageSize));
	if (pages <= 1) return null;
	return (
		<nav className="mt-4 flex items-center justify-between gap-4 border-t border-border pt-4 text-sm">
			<button
				type="button"
				className="underline disabled:no-underline disabled:opacity-50"
				disabled={page <= 1}
				onClick={() => onPage(page - 1)}
			>
				{messages.profile.previous}
			</button>
			<span>
				{messages.profile.page} {page} / {pages}
			</span>
			<button
				type="button"
				className="underline disabled:no-underline disabled:opacity-50"
				disabled={page >= pages}
				onClick={() => onPage(page + 1)}
			>
				{messages.profile.next}
			</button>
		</nav>
	);
}
