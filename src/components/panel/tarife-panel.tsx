import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { History } from "#/components/panel/tarife-history";
import { CurrentJob } from "#/components/panel/tarife-job";
import { Section } from "#/components/panel/tarife-shared";
import {
	Memberships,
	MidYear,
	NewYear,
	validYear,
} from "#/components/panel/tarife-steps";
import { PublishDialog } from "#/components/panel/yayin-dialog";
import { Badge } from "#/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { messages } from "#/lib/messages";
import {
	defaultYear,
	isActive,
	type Overview,
	tarifeQuery,
	type YearStep,
	yearStep,
} from "#/lib/tarife";

const t = messages.tarife;

/** The yearly tariff, step by step; what is shown follows the server. */
export function TarifePanel() {
	const { data, error, refetch } = useQuery(tarifeQuery());

	return (
		<>
			<h1 className="text-2xl font-extrabold">{t.heading}</h1>
			{error && (
				<p role="alert" className="mt-4">
					{error.message}{" "}
					<button type="button" className="underline" onClick={() => refetch()}>
						{messages.error.retry}
					</button>
				</p>
			)}
			{data && <Panel data={data} />}
		</>
	);
}

function Panel({ data }: { data: Overview }) {
	const [typed, setTyped] = useState<string | null>(null);
	const [chosen, setChosen] = useState<YearStep | null>(null);
	const typedYear = typed ?? String(defaultYear(data.editions));
	const year = Number(typedYear);
	const derived = yearStep(data, year);
	const step = chosen ?? derived;
	const [tab, setTab] = useState("year");
	// Its publish button is in the step; the list does not repeat it.
	const offered =
		tab === "year" &&
		validYear(year) &&
		step === "publish" &&
		data.editions.some((e) => e.year === year && !e.published)
			? year
			: null;

	return (
		<>
			{data.jobs.some(isActive) && (
				<output className="mt-4 block rounded-md border border-border bg-copy-pink p-3 text-sm">
					{t.busyNote}
				</output>
			)}
			<Editions data={data} offered={offered} />
			<Tabs value={tab} onValueChange={setTab} className="mt-6">
				<TabsList>
					<TabsTrigger value="year">{t.newYear}</TabsTrigger>
					<TabsTrigger value="items">{t.midYear}</TabsTrigger>
					<TabsTrigger value="members">{t.members}</TabsTrigger>
				</TabsList>
				<TabsContent value="year">
					<NewYear
						data={data}
						year={year}
						typedYear={typedYear}
						onYear={(value) => {
							setTyped(value);
							setChosen(null);
						}}
						step={step}
						derived={derived}
						onStep={setChosen}
					/>
				</TabsContent>
				<TabsContent value="items">
					<MidYear data={data} />
				</TabsContent>
				<TabsContent value="members">
					<Memberships data={data} />
				</TabsContent>
			</Tabs>
			<History data={data} />
		</>
	);
}

function Editions({
	data,
	offered,
}: {
	data: Overview;
	offered: number | null;
}) {
	const busy = data.jobs.some(isActive);
	// Publishing and going back are seen here, without opening the history.
	const publishing = data.jobs.find(
		(job) => job.kind === "publish" || job.kind === "rollback",
	);
	const shown =
		publishing && (isActive(publishing) || publishing === data.jobs[0]);

	return (
		<Section title={t.editions}>
			{data.editions.length === 0 ? (
				<p className="mt-2">{t.noEditions}</p>
			) : (
				<ul className="mt-2 flex flex-wrap gap-3">
					{data.editions.map((edition) => (
						<li key={edition.year} className="flex items-center gap-2">
							<Badge variant={edition.is_current ? "default" : "secondary"}>
								{edition.year}:{" "}
								{edition.is_current
									? t.current
									: edition.published
										? t.published
										: t.draft}
							</Badge>
							{!edition.is_current && edition.year !== offered && (
								<PublishDialog
									year={edition.year}
									rollback={edition.published}
									disabled={busy}
								/>
							)}
						</li>
					))}
				</ul>
			)}
			{shown && <CurrentJob job={publishing} />}
		</Section>
	);
}
