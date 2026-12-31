import { useForm } from "@tanstack/react-form";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
	columnVisibilityFeature,
	createColumnHelper,
	rowSortingFeature,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Columns3, Plus } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Sheet } from "#/components/box";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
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
import { messages } from "#/lib/messages";
import {
	COLUMNS,
	COLUMNS_KEY,
	type Columns,
	formatDate,
	formatDay,
	type ListSearch,
	listParams,
	PAGE_SIZES,
	parseColumns,
	parseYaziSearch,
	STATES,
	type YaziSort,
	type YaziSource,
	type YaziSummary,
	yaziListQuery,
} from "#/lib/yazi";

const columnNames = {
	title: messages.yazi.fields.title,
	published: messages.yazi.status,
	gazette_date: messages.yazi.gazetteDate,
	published_at: messages.yazi.publishedAt,
	updated_at: messages.yazi.updatedAt,
	saved_at: messages.yazi.savedAt,
};
const stateNames = {
	published: messages.yazi.published,
	unpublished: messages.yazi.unpublished,
	changed: messages.yazi.hasChanges,
};

const features = tableFeatures({ columnVisibilityFeature, rowSortingFeature });
const helper = createColumnHelper<typeof features, YaziSummary>();
const columns = helper.columns([
	helper.accessor("title", {
		header: columnNames.title,
		// The editor keeps the list's search, to come back to it.
		cell: ({ row }) => (
			<Link
				from="/yonetim/yazilar/"
				to="/yonetim/yazilar/$id"
				params={{ id: String(row.original.id) }}
				search={(search) => search}
				title={row.original.title}
				className="block truncate font-medium underline"
			>
				{row.original.title}
			</Link>
		),
	}),
	helper.accessor("published", {
		header: columnNames.published,
		cell: ({ row }) => <YaziStatus yazi={row.original} />,
	}),
	helper.accessor("gazette_date", {
		header: columnNames.gazette_date,
		cell: ({ getValue }) => formatDay(getValue()),
	}),
	helper.accessor("published_at", {
		header: columnNames.published_at,
		cell: ({ getValue }) => formatDate(getValue()),
	}),
	helper.accessor("updated_at", {
		header: columnNames.updated_at,
		cell: ({ getValue }) => formatDate(getValue()),
	}),
	helper.accessor("saved_at", {
		header: columnNames.saved_at,
		cell: ({ getValue }) => formatDate(getValue()),
	}),
]);
const none: YaziSummary[] = [];
const sources: [YaziSource | undefined, string][] = [
	[undefined, messages.yazi.sources.all],
	["own", messages.yazi.sources.own],
	["gazette", messages.yazi.sources.gazette],
];

export function YaziStatus({
	yazi,
}: {
	yazi: Pick<YaziSummary, "published" | "has_changes">;
}) {
	return (
		<span className="flex flex-wrap gap-1">
			<Badge variant={yazi.published ? "default" : "secondary"}>
				{yazi.published ? messages.yazi.published : messages.yazi.unpublished}
			</Badge>
			{yazi.has_changes && (
				<Badge variant="outline">{messages.yazi.hasChanges}</Badge>
			)}
		</span>
	);
}

/** What the list shows is in the address; the server filters, sorts and pages. */
export function YaziList({ search }: { search: ListSearch }) {
	const navigate = useNavigate({ from: "/yonetim/yazilar/" });
	const params = listParams(search);
	const { data, error, refetch, isPlaceholderData } = useQuery({
		...yaziListQuery(params),
		placeholderData: keepPreviousData,
	});
	const [visible, setVisible] = useColumns();
	const table = useTable({
		features,
		columns,
		data: data?.results ?? none,
		getRowId: (row) => String(row.id),
		manualSorting: true,
		state: {
			sorting: [{ id: params.sort, desc: params.order === "desc" }],
			columnVisibility: visible,
		},
	});
	const pages = data ? Math.max(Math.ceil(data.count / data.page_size), 1) : 1;
	const past = data !== undefined && !isPlaceholderData && params.page > pages;

	/** Anything but turning the page starts again from the first one. */
	function show(next: ListSearch, replace = false) {
		navigate({
			search: parseYaziSearch({ ...search, sayfa: undefined, ...next }),
			replace,
			resetScroll: false,
		});
	}

	// The last Yazı of the last page is gone, or the address was made up.
	useEffect(() => {
		if (past) {
			navigate({
				search: (now) => parseYaziSearch({ ...now, sayfa: pages }),
				replace: true,
			});
		}
	}, [past, pages, navigate]);

	/** A narrow screen has the title and the status, whatever was chosen. */
	function cellClass(column: { id: string; getIsVisible: () => boolean }) {
		const { id } = column;
		if (id === "title") return "w-full max-w-0";
		const shown = column.getIsVisible();
		if (id === "published") return shown ? undefined : "md:hidden";
		return shown ? "hidden md:table-cell" : "hidden";
	}

	return (
		<>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h1 className="text-2xl font-extrabold">{messages.yazi.heading}</h1>
				<Button asChild>
					<Link
						from="/yonetim/yazilar/"
						to="/yonetim/yazilar/$id"
						params={{ id: "yeni" }}
						search={(now) => now}
					>
						<Plus aria-hidden="true" />
						{messages.yazi.newLabel}
					</Link>
				</Button>
			</div>
			<Sheet id="yazi-list" label={messages.yazi.listLabel} className="mt-4">
				<fieldset className="flex flex-wrap items-center gap-2">
					<legend className="sr-only">{messages.yazi.sources.label}</legend>
					{sources.map(([value, label]) => (
						<Button
							key={label}
							type="button"
							size="sm"
							variant={search.kaynak === value ? "default" : "outline"}
							aria-pressed={search.kaynak === value}
							onClick={() => show({ kaynak: value })}
						>
							{label}
						</Button>
					))}
				</fieldset>
				{search.kaynak === "gazette" && (
					<p className="mt-2 text-sm">{messages.yazi.gazetteHint}</p>
				)}
				<div className="mt-3 flex flex-wrap items-end gap-3">
					<TitleSearch
						// The address is the newer one after "back".
						key={search.q ?? ""}
						q={search.q ?? ""}
						onSearch={(q) => show({ q })}
					/>
					<Choice
						label={messages.yazi.status}
						value={search.durum ?? "all"}
						options={[
							["all", messages.yazi.statusAll],
							...STATES.map((state): [string, string] => [
								state,
								stateNames[state],
							]),
						]}
						onChange={(value) =>
							show({ durum: STATES.find((state) => state === value) })
						}
					/>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								type="button"
								variant="outline"
								className="ml-auto hidden md:inline-flex"
							>
								<Columns3 aria-hidden="true" />
								{messages.yazi.columns}
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							{COLUMNS.map((id) => (
								<DropdownMenuCheckboxItem
									key={id}
									checked={visible[id]}
									onCheckedChange={(checked) =>
										setVisible({ ...visible, [id]: checked })
									}
									// Stays open for the next choice.
									onSelect={(event) => event.preventDefault()}
								>
									{columnNames[id]}
								</DropdownMenuCheckboxItem>
							))}
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
				{error && (
					<p role="alert" className="mt-4">
						{error.message}{" "}
						<button
							type="button"
							className="underline"
							onClick={() => refetch()}
						>
							{messages.error.retry}
						</button>
					</p>
				)}
				{data && (
					<output className="mt-4 block text-sm">
						{data.count > 0
							? `${data.count} ${messages.yazi.count}`
							: search.q || search.durum
								? messages.yazi.noMatch
								: search.kaynak === "gazette"
									? messages.yazi.gazetteEmpty
									: messages.yazi.empty}
					</output>
				)}
				{data !== undefined && data.count > 0 && (
					<div className="mt-2">
						<Table>
							<TableHeader>
								{table.getHeaderGroups().map((group) => (
									<TableRow key={group.id}>
										{group.headers.map((header) => {
											const { column } = header;
											const sorted = column.getIsSorted();
											const Arrow = sorted === "asc" ? ArrowUp : ArrowDown;
											return (
												<TableHead
													key={header.id}
													className={cellClass(column)}
													aria-sort={
														sorted === "asc"
															? "ascending"
															: sorted === "desc"
																? "descending"
																: undefined
													}
												>
													{column.id === "published" ? (
														<table.FlexRender header={header} />
													) : (
														<button
															type="button"
															className="inline-flex items-center gap-1"
															onClick={() =>
																show({
																	sirala: column.id as YaziSort,
																	// A title starts at A, a date at the newest.
																	yon: (
																		sorted
																			? sorted === "desc"
																			: column.id === "title"
																	)
																		? "asc"
																		: undefined,
																})
															}
														>
															<table.FlexRender header={header} />
															{sorted && (
																<Arrow aria-hidden="true" className="size-4" />
															)}
														</button>
													)}
												</TableHead>
											);
										})}
									</TableRow>
								))}
							</TableHeader>
							<TableBody>
								{table.getRowModel().rows.map((row) => (
									<TableRow key={row.id}>
										{row.getAllCells().map((cell) => (
											<TableCell
												key={cell.id}
												className={`py-1 whitespace-nowrap md:[&>span]:flex-nowrap ${cellClass(cell.column) ?? ""}`}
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
				<div className="mt-4 flex flex-wrap items-end justify-between gap-3">
					<Choice
						label={messages.yazi.pageSize}
						value={String(params.page_size)}
						options={PAGE_SIZES.map((size) => [String(size), String(size)])}
						onChange={(value) =>
							show({
								boyut: value === "10" ? undefined : (Number(value) as 20),
							})
						}
					/>
					{(pages > 1 || params.page > 1) && (
						<nav
							aria-label={messages.search.pagination}
							className="flex items-center gap-3"
						>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={params.page === 1}
								onClick={() => show({ sayfa: params.page - 1 })}
							>
								{messages.yazi.previous}
							</Button>
							<span className="text-sm">
								{params.page} / {pages}
							</span>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={params.page >= pages}
								onClick={() => show({ sayfa: params.page + 1 })}
							>
								{messages.yazi.next}
							</Button>
						</nav>
					)}
				</div>
			</Sheet>
		</>
	);
}

/** The chosen columns, remembered in this browser. */
function useColumns() {
	// The panel is not rendered on the server, but the storage may be refused.
	const [visible, setVisible] = useState(() => {
		try {
			return parseColumns(window.localStorage.getItem(COLUMNS_KEY));
		} catch {
			return parseColumns(null);
		}
	});
	function choose(next: Columns) {
		setVisible(next);
		try {
			window.localStorage.setItem(COLUMNS_KEY, JSON.stringify(next));
		} catch {
			// Kept for this visit only.
		}
	}
	return [visible, choose] as const;
}

function Choice({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: string;
	options: [string, string][];
	onChange: (value: string) => void;
}) {
	const id = useId();

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id}>{label}</Label>
			<Select value={value} onValueChange={onChange}>
				<SelectTrigger id={id}>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{options.map(([option, name]) => (
						<SelectItem key={option} value={option}>
							{name}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}

function TitleSearch({
	q,
	onSearch,
}: {
	q: string;
	onSearch: (q: string) => void;
}) {
	const id = useId();
	const form = useForm({
		defaultValues: { q },
		onSubmit: ({ value }) => onSearch(value.q.trim()),
	});

	return (
		<search className="min-w-60 flex-1">
			<form
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					form.handleSubmit();
				}}
				className="flex flex-col gap-2"
			>
				<form.Field name="q">
					{(field) => (
						<>
							<Label htmlFor={id}>{messages.yazi.searchLabel}</Label>
							<div className="flex gap-2">
								<Input
									id={id}
									name={field.name}
									type="search"
									autoComplete="off"
									maxLength={200}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
								<Button type="submit">{messages.search.submit}</Button>
							</div>
						</>
					)}
				</form.Field>
			</form>
		</search>
	);
}
