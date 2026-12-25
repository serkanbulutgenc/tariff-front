import { useForm } from "@tanstack/react-form";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { Fragment, useEffect, useId } from "react";
import { Sheet } from "#/components/box";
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
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import {
	type Empty,
	type ItemSummary,
	itemListQuery,
	itemName,
	itemQuery,
	keyOf,
	type ListSearch,
} from "#/lib/kalemler";
import { messages } from "#/lib/messages";
import { type Overview, tarifeQuery } from "#/lib/tarife";
import { breadcrumbOf, formatCode } from "#/lib/tariff";
import { withTitle } from "#/lib/titles";
import { sectionKey } from "#/lib/tree";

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

/** Finds an item: by Kod or name, by an empty field, or down the Tarife Ağacı. */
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
					<Results year={year} search={search} />
				</>
			)}
		</>
	);
}

const ANY = "any";
const EMPTY_OPTIONS: Empty[] = ["description", "unit", "legal_limit"];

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
		defaultValues: { q: search.q ?? "", bos: search.bos ?? ANY },
		onSubmit: ({ value }) =>
			navigate({
				to: "/yonetim/kalemler",
				search: {
					yil: year,
					q: value.q.trim() || undefined,
					bos: EMPTY_OPTIONS.find((empty) => empty === value.bos),
				},
			}),
	});

	// The address changed (Back, a link): show what it says. Not by remounting,
	// which would take the focus from the search box.
	useEffect(() => {
		form.reset({ q: search.q ?? "", bos: search.bos ?? ANY });
	}, [form, search.q, search.bos]);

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
							// A Kod or page of one edition may not be in another.
							search: { yil: Number(value), q: search.q, bos: search.bos },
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
			<form.Field name="bos">
				{(field) => (
					<div className="flex flex-col gap-1">
						<Label htmlFor={`${id}-empty`}>{t.emptyFilter}</Label>
						<Select
							value={field.state.value}
							onValueChange={(value) =>
								field.handleChange(value as Empty | typeof ANY)
							}
						>
							<SelectTrigger id={`${id}-empty`}>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value={ANY}>{t.anyItem}</SelectItem>
								{EMPTY_OPTIONS.map((empty) => (
									<SelectItem key={empty} value={empty}>
										{t.emptyOptions[empty]}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				)}
			</form.Field>
			<Button type="submit">{t.find}</Button>
		</form>
	);
}

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, ItemSummary>();
const none: ItemSummary[] = [];
/** Columns of a wide screen; a phone shows the Kod and actions with the name. */
const wideOnly = new Set([
	"code",
	"has_description",
	"unit",
	"legal_limit",
	"actions",
]);
const wideClass = (id: string) =>
	wideOnly.has(id) ? "hidden md:table-cell" : undefined;

/** A GTİP's field, or that it has none to fill. */
const gtipValue = (item: ItemSummary, value: string | null) =>
	item.level === "gtip" ? (value ?? t.notFilled) : messages.tarife.none;

/** Edits one item, or lists what is under it. */
function Actions({
	year,
	search,
	editable,
	item,
}: {
	year: number;
	search: ListSearch;
	editable: boolean;
	item: ItemSummary;
}) {
	const open = editable ? t.edit : t.view;
	return (
		<div className="flex flex-wrap gap-2">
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
			{!item.is_leaf && (
				<Button asChild variant="ghost" size="sm">
					<Link
						to="/yonetim/kalemler"
						search={{ yil: year, ust: keyOf(item) }}
						aria-label={`${t.under}: ${itemLabel(item)}`}
					>
						{t.under}
					</Link>
				</Button>
			)}
		</div>
	);
}

function columnsFor(year: number, search: ListSearch, editable: boolean) {
	return helper.columns([
		helper.display({
			id: "code",
			header: t.code,
			cell: ({ row }) => (
				<span className="font-mono font-bold whitespace-nowrap">
					{itemLabel(row.original)}
				</span>
			),
		}),
		helper.accessor("name", {
			header: t.name,
			cell: ({ row }) => (
				<div className="flex flex-col gap-1 whitespace-normal md:min-w-40">
					<span className="font-mono font-bold md:hidden">
						{itemLabel(row.original)}
					</span>
					<span>{itemName(row.original)}</span>
					<div className="md:hidden">
						<Actions
							year={year}
							search={search}
							editable={editable}
							item={row.original}
						/>
					</div>
				</div>
			),
		}),
		helper.accessor("has_description", {
			header: t.fields.description,
			cell: ({ getValue }) => (getValue() ? t.filled : t.notFilled),
		}),
		helper.accessor("unit", {
			header: t.fields.unit,
			cell: ({ row }) => gtipValue(row.original, row.original.unit),
		}),
		helper.accessor("legal_limit", {
			header: t.fields.legal_limit,
			cell: ({ row }) => (
				<span className="tab-nums font-mono">
					{gtipValue(
						row.original,
						row.original.legal_limit?.replace(".", ",") ?? null,
					)}
				</span>
			),
		}),
		helper.display({
			id: "actions",
			header: messages.uyeler.actions,
			cell: ({ row }) => (
				<Actions
					year={year}
					search={search}
					editable={editable}
					item={row.original}
				/>
			),
		}),
	]);
}

function Results({ year, search }: { year: number; search: ListSearch }) {
	const { data, error, refetch } = useQuery({
		...itemListQuery(year, search),
		placeholderData: keepPreviousData,
	});
	const table = useTable({
		features,
		columns: columnsFor(year, search, data?.editable ?? false),
		data: data?.results ?? none,
		getRowId: keyOf,
	});
	const page = search.sayfa ?? 1;
	const pages = data ? Math.ceil(data.count / data.page_size) : 0;
	const goTo = (next: number) => ({
		...search,
		yil: year,
		sayfa: next > 1 ? next : undefined,
	});

	return (
		<Sheet
			id="kalem-results"
			label={t.resultsHeading}
			aside={data && <output>{`${data.count} ${t.countUnit}`}</output>}
			className="mt-6"
		>
			{!search.q && !search.bos && <Trail year={year} ust={search.ust} />}
			{data && !data.editable && (
				<p className="mt-2 text-sm font-medium">{t.readOnly}</p>
			)}
			{error && <Failure error={error} retry={() => refetch()} />}
			{!data && !error && (
				<output className="mt-2 block text-sm">{t.loading}</output>
			)}
			{data?.count === 0 && <p className="mt-2">{t.noItems}</p>}
			{data !== undefined && data.results.length > 0 && (
				<div className="mt-2">
					<Table>
						<TableHeader>
							{table.getHeaderGroups().map((group) => (
								<TableRow key={group.id}>
									{group.headers.map((header) => (
										<TableHead
											key={header.id}
											className={wideClass(header.column.id)}
										>
											<table.FlexRender header={header} />
										</TableHead>
									))}
								</TableRow>
							))}
						</TableHeader>
						<TableBody>
							{table.getRowModel().rows.map((row) => (
								<TableRow key={row.id}>
									{row.getAllCells().map((cell) => (
										<TableCell
											key={cell.id}
											className={wideClass(cell.column.id)}
										>
											<table.FlexRender cell={cell} />
										</TableCell>
									))}
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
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

/** Where in the Tarife Ağacı the list is, with the way back up. */
function Trail({ year, ust }: { year: number; ust: string | undefined }) {
	const { data } = useQuery({
		...itemQuery(year, ust ?? ""),
		enabled: ust !== undefined,
	});
	if (!ust) return null;
	const above = data ? breadcrumbOf(data.ancestors.map(withTitle)) : [];
	const link = "underline underline-offset-4";

	return (
		<nav aria-label={t.trail} className="flex flex-wrap gap-x-2 text-sm">
			<Link to="/yonetim/kalemler" search={{ yil: year }} className={link}>
				{t.tree}
			</Link>
			{above.map((crumb) => {
				const key =
					crumb.kind === "section" ? sectionKey(crumb.no) : crumb.code;
				return (
					<Fragment key={key}>
						<span aria-hidden="true">/</span>
						<Link
							to="/yonetim/kalemler"
							search={{ yil: year, ust: key }}
							className={link}
						>
							{crumb.kind === "section"
								? `${messages.tariff.section} ${crumb.no}`
								: formatCode(crumb.code)}
						</Link>
					</Fragment>
				);
			})}
			{data && (
				<>
					<span aria-hidden="true">/</span>
					<span aria-current="location" className="font-semibold">
						{itemLabel(data)} {itemName(data)}
					</span>
				</>
			)}
		</nav>
	);
}
