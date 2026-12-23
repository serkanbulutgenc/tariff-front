import { ExternalLink, Scale } from "lucide-react";
import { Sheet } from "#/components/box";
import {
	type BtbResult,
	formatBtbDate,
	formatSyncedAt,
	isTruncated,
} from "#/lib/btb";
import { messages } from "#/lib/messages";

/** GTB's public search page: a BTB's detail page has no address of its own. */
export const BTB_SEARCH_URL =
	"https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama";

const mono = "font-mono font-bold tracking-wide tabular-nums";

/** The BTB tab: one blue sheet with the note, every entry open, and the credit. */
export function BtbPanel({ result }: { result: BtbResult }) {
	const t = messages.btb;
	if (result.status === "unavailable") {
		return (
			<Sheet id="btb-heading" label={t.heading}>
				<p>{t.unavailable}</p>
			</Sheet>
		);
	}

	return (
		<Sheet id="btb-heading" label={t.heading}>
			<p
				role="note"
				className="flex max-w-[70ch] gap-2 rounded-md border border-border bg-copy-pink p-3 text-sm"
			>
				<Scale aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
				{t.note}
			</p>
			<ol aria-label={t.list} className="mt-4 divide-y divide-border">
				{result.results.map((btb) => (
					<li key={btb.no} className="py-4 first:pt-0">
						<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
							<span className={mono}>{btb.no}</span>
							<span className="text-sm text-muted-foreground">
								{t.validFrom}:{" "}
								<time dateTime={btb.validity_start}>
									{formatBtbDate(btb.validity_start)}
								</time>
							</span>
						</div>
						{/* Verbatim, line breaks of the source kept. */}
						<p className="mt-2 max-w-[70ch] text-pretty whitespace-pre-line">
							{btb.description}
						</p>
						{btb.rationale.trim() && (
							<p className="mt-2 max-w-[70ch] text-sm text-muted-foreground whitespace-pre-line">
								<span className="font-semibold">{t.rationale}:</span>{" "}
								{btb.rationale}
							</p>
						)}
					</li>
				))}
			</ol>
			{isTruncated(result) && (
				<p className="mt-2 text-sm font-semibold">{t.firstHundred}</p>
			)}
			{result.syncedAt && (
				<p className="mt-4 text-sm text-muted-foreground">
					{t.syncedAt}: {formatSyncedAt(result.syncedAt)}
				</p>
			)}
			<p className="mt-2 text-sm text-muted-foreground">
				{t.sourcePrefix}{" "}
				<a
					href={BTB_SEARCH_URL}
					target="_blank"
					rel="noreferrer noopener"
					className="inline-flex items-center gap-1 underline decoration-input underline-offset-4 hover:decoration-current"
				>
					{t.sourceLink}
					<ExternalLink aria-hidden="true" className="size-3" />
				</a>
				. {t.sourceHint}
			</p>
		</Sheet>
	);
}
