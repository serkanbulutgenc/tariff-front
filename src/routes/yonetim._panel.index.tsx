import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Sheet } from "#/components/box";
import { messages } from "#/lib/messages";
import { isActive, tarifeQuery } from "#/lib/tarife";
import { uyeListQuery } from "#/lib/uyeler";
import { listParams, yaziListQuery } from "#/lib/yazi";

export const Route = createFileRoute("/yonetim/_panel/")({
	component: Overview,
});

const t = messages.panel;

/** What is there and what waits for the Yönetici, from the panel's own APIs. */
function Overview() {
	// Twenty: the open ones are counted among the last saved.
	const yazilar = useQuery(yaziListQuery(listParams({ boyut: 20 })));
	const gazette = useQuery(yaziListQuery(listParams({ kaynak: "gazette" })));
	const uyeler = useQuery(uyeListQuery("", 1));
	const tarife = useQuery(tarifeQuery());

	const current = tarife.data?.editions.find((e) => e.is_current);
	const draftEditions =
		tarife.data?.editions.filter((e) => !e.published).length ?? 0;
	const active = tarife.data?.jobs.filter(isActive).length ?? 0;
	const failed =
		tarife.data?.jobs.filter((j) => j.state === "failed").length ?? 0;
	const open =
		yazilar.data?.results.filter((y) => !y.published || y.has_changes).length ??
		0;
	const waiting = gazette.data?.count ?? 0;

	const rows: [string, ReactNode][] = [
		[t.counts.yazilar, yazilar.data?.count ?? "—"],
		[t.counts.gazette, gazette.data?.count ?? "—"],
		[t.counts.uyeler, uyeler.data?.count ?? "—"],
		[t.counts.edition, current?.year ?? "—"],
	];
	const todo: [
		boolean,
		string,
		ReactNode,
		"/yonetim/tarife" | "/yonetim/yazilar",
	][] = [
		[
			draftEditions > 0,
			"draft",
			`${draftEditions} ${t.draftEditions}`,
			"/yonetim/tarife",
		],
		[active > 0, "active", `${active} ${t.activeJobs}`, "/yonetim/tarife"],
		[failed > 0, "failed", `${failed} ${t.failedJobs}`, "/yonetim/tarife"],
		[open > 0, "open", `${open} ${t.openYazilar}`, "/yonetim/yazilar"],
		[
			waiting > 0,
			"gazette",
			`${waiting} ${t.gazetteWaiting}`,
			"/yonetim/yazilar",
		],
	];
	const items = todo.filter(([show]) => show);
	const failedToLoad =
		yazilar.isError || uyeler.isError || tarife.isError || gazette.isError;

	return (
		<>
			<h1 className="text-2xl font-extrabold">{t.overview}</h1>
			<div className="mt-4 grid gap-6 xl:grid-cols-2">
				<Sheet id="ozet" label={t.summary}>
					<dl className="divide-y divide-border">
						{rows.map(([label, value]) => (
							<div
								key={label}
								className="flex items-baseline justify-between gap-4 py-2"
							>
								<dt>{label}</dt>
								<dd className="font-mono text-lg font-bold tabular-nums">
									{value}
								</dd>
							</div>
						))}
					</dl>
					{failedToLoad && (
						<p role="alert" className="mt-3 text-sm font-semibold">
							{t.loadFailed}
						</p>
					)}
				</Sheet>
				<Sheet id="dikkat" label={t.attention} copy="pink">
					{items.length === 0 ? (
						<p>{t.nothingToDo}</p>
					) : (
						<ul className="space-y-3">
							{items.map(([, key, text, to]) => (
								<li key={key}>
									<Link to={to} className="underline">
										{text}
									</Link>
								</li>
							))}
						</ul>
					)}
				</Sheet>
			</div>
		</>
	);
}
