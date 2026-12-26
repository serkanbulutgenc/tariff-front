import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { type Correction, correctionText, historyQuery } from "#/lib/kalemler";
import { messages } from "#/lib/messages";
import { formatDate } from "#/lib/yazi";

const t = messages.kalemler;
/** A longer value, an Açıklama mostly, is shown only on request. */
const LONG = 120;

/** The item's Düzeltme Kaydı, newest first. */
export function KalemHistory({ year, kalem }: { year: number; kalem: string }) {
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(historyQuery(year, kalem, page));
	const pages = data ? Math.ceil(data.count / data.page_size) : 1;

	return (
		<Sheet id="kalem-history" label={t.history} className="mt-4">
			{error ? (
				<p role="alert" className="text-sm">
					{error.message}{" "}
					<button type="button" className="underline" onClick={() => refetch()}>
						{messages.error.retry}
					</button>
				</p>
			) : !data ? (
				<output className="text-sm">{t.loading}</output>
			) : data.count === 0 ? (
				<p className="text-sm">{t.noHistory}</p>
			) : (
				<ol className="flex flex-col gap-3 text-sm">
					{data.results.map((entry) => (
						<li
							key={`${entry.at}-${entry.field}-${entry.group}`}
							className="border-b pb-3 last:border-b-0 last:pb-0"
						>
							<p>
								<span className="font-semibold">{fieldName(entry)}</span>
								<span className="text-muted-foreground">
									{" · "}
									{entry.by ?? t.goneAccount}, {formatDate(entry.at)}
								</span>
							</p>
							<p className="flex flex-wrap items-baseline gap-x-2">
								<Value entry={entry} text={entry.old} />
								<span aria-hidden="true">→</span>
								<span className="sr-only">yerine</span>
								<Value entry={entry} text={entry.new} />
							</p>
						</li>
					))}
				</ol>
			)}
			{pages > 1 && (
				<nav aria-label={t.pages} className="mt-3 flex gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={page <= 1}
						onClick={() => setPage(page - 1)}
					>
						{t.newer}
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={page >= pages}
						onClick={() => setPage(page + 1)}
					>
						{t.older}
					</Button>
				</nav>
			)}
		</Sheet>
	);
}

const fieldName = ({ field, group }: Correction) =>
	group ? `${t.fields[field]} (${group})` : t.fields[field];

function Value({ entry, text }: { entry: Correction; text: string }) {
	const shown = correctionText(entry.field, text);
	if (shown.length <= LONG) return <span className="break-words">{shown}</span>;
	return (
		<details className="min-w-0">
			<summary className="cursor-pointer">
				{shown.slice(0, LONG)}… <span className="underline">{t.showAll}</span>
			</summary>
			<p className="whitespace-pre-wrap break-words">{shown}</p>
		</details>
	);
}
