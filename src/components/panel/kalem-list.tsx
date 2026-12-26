import { useForm } from "@tanstack/react-form";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useId } from "react";
import { Sheet } from "#/components/box";
import { KalemTree } from "#/components/panel/kalem-tree";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import {
	type ItemSummary,
	itemListQuery,
	itemName,
	keyOf,
	type ListSearch,
} from "#/lib/kalemler";
import { messages } from "#/lib/messages";
import { type Overview, tarifeQuery } from "#/lib/tarife";
import { formatCode } from "#/lib/tariff";

const t = messages.kalemler;
type Edition = Overview["editions"][number];

/** "Bölüm 3" or the dotted Kod. */
export const itemLabel = (item: Pick<ItemSummary, "code" | "section_no">) =>
	item.code === null
		? `${messages.tariff.section} ${item.section_no}`
		: formatCode(item.code);

export const editionLabel = (edition: Edition) =>
	`${edition.year} (${
		edition.is_current
			? messages.tarife.current
			: edition.published
				? messages.tarife.published
				: messages.tarife.draft
	})`;

function Failure({ error, retry }: { error: Error; retry: () => void }) {
	return (
		<p role="alert" className="mt-4">
			{error.message}{" "}
			<button type="button" className="underline" onClick={retry}>
				{messages.error.retry}
			</button>
		</p>
	);
}

/** Picks an item: down the Tarife Ağacı, or by Kod or name. */
export function KalemList({ search }: { search: ListSearch }) {
	const { data, error, refetch } = useQuery(tarifeQuery());
	const editions = data?.editions ?? [];
	const year =
		search.yil ??
		(editions.find((edition) => edition.is_current) ?? editions[0])?.year;

	return (
		<>
			<h1 className="text-2xl font-extrabold">{t.heading}</h1>
			<p className="mt-2 max-w-[70ch] text-sm">{t.intro}</p>
			{error && <Failure error={error} retry={() => refetch()} />}
			{data && year === undefined && (
				<p className="mt-4">{messages.tarife.noEditions}</p>
			)}
			{data && year !== undefined && (
				<>
					<Sheet id="kalem-find" label={t.findHeading} className="mt-4">
						<FindForm editions={editions} year={year} search={search} />
					</Sheet>
					{search.q ? (
						<Results year={year} search={search} />
					) : (
						<KalemTree year={year} search={search} />
					)}
				</>
			)}
		</>
	);
}

function FindForm({
	editions,
	year,
	search,
}: {
	editions: Edition[];
	year: number;
	search: ListSearch;
}) {
	const id = useId();
	const navigate = useNavigate();
	const form = useForm({
		defaultValues: { q: search.q ?? "" },
		onSubmit: ({ value }) =>
			navigate({
				to: "/yonetim/kalemler",
				search: {
					yil: year,
					q: value.q.trim() || undefined,
					acik: search.acik,
				},
			}),
	});

	// The address changed (Back, a link): show what it says. Not by remounting,
	// which would take the focus from the search box.
	useEffect(() => {
		form.reset({ q: search.q ?? "" });
	}, [form, search.q]);

	return (
		<form
			method="post"
			onSubmit={(event) => {
				event.preventDefault();
				form.handleSubmit();
			}}
			className="flex flex-wrap items-end gap-3"
		>
			<div className="flex flex-col gap-1">
				<Label htmlFor={`${id}-year`}>{t.edition}</Label>
				<Select
					value={String(year)}
					onValueChange={(value) =>
						navigate({
							to: "/yonetim/kalemler",
							// A results page of one edition may not be in another.
							search: { yil: Number(value), q: search.q, acik: search.acik },
						})
					}
				>
					<SelectTrigger id={`${id}-year`}>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{editions.map((edition) => (
							<SelectItem key={edition.year} value={String(edition.year)}>
								{editionLabel(edition)}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<form.Field name="q">
				{(field) => (
					<div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
						<Label htmlFor={`${id}-q`}>{t.query}</Label>
						<Input
							id={`${id}-q`}
							type="search"
							maxLength={200}
							value={field.state.value}
							onBlur={field.handleBlur}
							onChange={(event) => field.handleChange(event.target.value)}
						/>
					</div>
				)}
			</form.Field>
			<Button type="submit">{t.find}</Button>
		</form>
	);
}

function Results({ year, search }: { year: number; search: ListSearch }) {
	const { data, error, refetch } = useQuery({
		...itemListQuery(year, search),
		placeholderData: keepPreviousData,
	});
	const page = search.sayfa ?? 1;
	const pages = data ? Math.ceil(data.count / data.page_size) : 0;
	const goTo = (next: number) => ({
		...search,
		yil: year,
		sayfa: next > 1 ? next : undefined,
	});
	const open = data?.editable ? t.edit : t.view;
	return (
		<Sheet
			id="kalem-results"
			label={t.resultsHeading}
			aside={data && <output>{`${data.count} ${t.countUnit}`}</output>}
			className="mt-6"
		>
			<Link
				to="/yonetim/kalemler"
				search={{ yil: year, acik: search.acik }}
				className="text-sm underline underline-offset-4"
			>
				{t.backToTree}
			</Link>
			{data && !data.editable && (
				<p className="mt-2 text-sm font-medium">{t.readOnly}</p>
			)}
			{error && <Failure error={error} retry={() => refetch()} />}
			{!data && !error && (
				<output className="mt-2 block text-sm">{t.loading}</output>
			)}
			{data?.count === 0 && <p className="mt-2">{t.noItems}</p>}
			{data !== undefined && data.results.length > 0 && (
				<ul className="mt-2 divide-y divide-border">
					{data.results.map((item) => (
						<li
							key={keyOf(item)}
							className="flex flex-wrap items-start gap-x-4 gap-y-1 py-2"
						>
							<span className="min-w-[8.5rem] font-mono font-bold">
								{itemLabel(item)}
							</span>
							<span className="min-w-0 flex-1 basis-48">{itemName(item)}</span>
							<Button asChild variant="outline" size="sm">
								<Link
									to="/yonetim/kalemler/$yil/$kalem"
									params={{ yil: String(year), kalem: keyOf(item) }}
									search={search}
									aria-label={`${open}: ${itemLabel(item)}`}
								>
									{open}
								</Link>
							</Button>
						</li>
					))}
				</ul>
			)}
			{(pages > 1 || page > 1) && (
				<nav aria-label={t.pages} className="mt-4 flex items-center gap-2">
					{page > 1 && (
						<Button asChild variant="outline" size="sm">
							<Link to="/yonetim/kalemler" search={goTo(page - 1)}>
								{messages.yazi.previous}
							</Link>
						</Button>
					)}
					<span className="text-sm">
						{page} / {Math.max(pages, 1)}
					</span>
					{page < pages && (
						<Button asChild variant="outline" size="sm">
							<Link to="/yonetim/kalemler" search={goTo(page + 1)}>
								{messages.yazi.next}
							</Link>
						</Button>
					)}
				</nav>
			)}
		</Sheet>
	);
}
