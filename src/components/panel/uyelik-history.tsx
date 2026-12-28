import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { groupHistoryQuery } from "#/lib/uyelik";
import { formatDate } from "#/lib/yazi";

const t = messages.kalemler;

/** The group's Düzeltme Kaydı of its membership, newest first. */
export function UyelikHistory({
	year,
	group,
}: {
	year: number;
	group: string;
}) {
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(
		groupHistoryQuery(year, group, page),
	);
	const pages = data ? Math.ceil(data.count / data.page_size) : 1;
	const value = (text: string) => text || messages.uyelik.notMember;

	return (
		<Sheet id="uyelik-history" label={t.history} className="mt-4">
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
							key={`${entry.at}-${entry.country}`}
							className="border-b pb-3 last:border-b-0 last:pb-0"
						>
							<p>
								<span className="font-semibold">
									{entry.name} ({entry.country})
								</span>
								<span className="text-muted-foreground">
									{" · "}
									{entry.by ?? t.goneAccount}, {formatDate(entry.at)}
								</span>
							</p>
							<p className="flex flex-wrap items-baseline gap-x-2">
								<span className="break-words">{value(entry.old)}</span>
								<span aria-hidden="true">→</span>
								<span className="sr-only">yerine</span>
								<span className="break-words">{value(entry.new)}</span>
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
