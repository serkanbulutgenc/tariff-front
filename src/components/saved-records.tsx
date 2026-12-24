/** How a saved Kod looks, in every collection of the Üye. */
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { SavedRecord } from "#/lib/me";
import { messages } from "#/lib/messages";
import { MAX_QUERY_LENGTH } from "#/lib/search";
import { formatCode, plainName } from "#/lib/tariff";
import { codeName } from "#/lib/titles";

/** The strip of a personal page: how many Kods the current edition lacks. */
export function MissingBanner({ count }: { count: number }) {
	if (count === 0) return null;
	return (
		<p className="mt-4 rounded-md border p-3 text-sm font-medium">
			{count} {messages.saved.missing}
		</p>
	);
}

/** A Kod the current edition no longer has is faded and leads to a search. */
export function SavedRecordRow({
	record,
	edition,
	children,
}: {
	record: Pick<SavedRecord, "code" | "name" | "found">;
	edition: number;
	/** What can be done with the row. */
	children?: ReactNode;
}) {
	const label = (
		<>
			<span className="font-mono">{formatCode(record.code)}</span>{" "}
			{codeName(record.code, record.name)}
		</>
	);

	return (
		<div className="flex flex-wrap items-start justify-between gap-3">
			<div className="min-w-0 flex-1">
				{record.found ? (
					<Link
						to="/tarife/$kod"
						params={{ kod: record.code }}
						className="underline"
					>
						{label}
					</Link>
				) : (
					<>
						<span className="text-muted-foreground">{label}</span>
						<p className="mt-1 text-sm">
							{messages.saved.notInEditionStart} {edition}{" "}
							{messages.saved.notInEditionEnd}{" "}
							<Link
								to="/ara"
								search={{
									q: plainName(record.name).slice(0, MAX_QUERY_LENGTH),
								}}
								className="underline"
							>
								{messages.saved.searchByName}
							</Link>
						</p>
					</>
				)}
			</div>
			{children}
		</div>
	);
}
