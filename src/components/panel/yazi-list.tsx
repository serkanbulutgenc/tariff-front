import { useForm } from "@tanstack/react-form";
import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { useId, useState } from "react";
import { Sheet } from "#/components/box";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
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
	browserYazilar,
	formatDate,
	formatDay,
	type YaziSource,
	type YaziSummary,
	yaziListKey,
	yaziListQuery,
} from "#/lib/yazi";

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, YaziSummary>();
const columns = helper.columns([
	helper.accessor("title", {
		header: messages.yazi.fields.title,
		cell: ({ row }) => (
			<>
				<Link
					to="/yonetim/yazilar/$id"
					params={{ id: String(row.original.id) }}
					className="font-medium underline"
				>
					{row.original.title}
				</Link>
				<span className="mt-1 block text-xs text-muted-foreground md:hidden">
					{row.original.gazette_date && (
						<>
							{messages.yazi.gazetteDate}:{" "}
							{formatDay(row.original.gazette_date)}
							<br />
						</>
					)}
					{messages.yazi.savedAt}: {formatDate(row.original.saved_at)}
				</span>
			</>
		),
	}),
	helper.accessor("published", {
		header: messages.yazi.status,
		cell: ({ row }) => <YaziStatus yazi={row.original} />,
	}),
	helper.accessor("gazette_date", {
		header: messages.yazi.gazetteDate,
		cell: ({ getValue }) => formatDay(getValue()),
	}),
	helper.accessor("published_at", {
		header: messages.yazi.publishedAt,
		cell: ({ getValue }) => formatDate(getValue()),
	}),
	helper.accessor("updated_at", {
		header: messages.yazi.updatedAt,
		cell: ({ getValue }) => formatDate(getValue()),
	}),
	helper.accessor("saved_at", {
		header: messages.yazi.savedAt,
		cell: ({ getValue }) => formatDate(getValue()),
	}),
]);
const none: YaziSummary[] = [];
/** The dates that fit only a wide screen; the title and status come first. */
const wideOnly = new Set([
	"gazette_date",
	"published_at",
	"updated_at",
	"saved_at",
]);
const wideClass = (id: string) =>
	wideOnly.has(id) ? "hidden md:table-cell" : undefined;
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

export function YaziList() {
	const [page, setPage] = useState(1);
	const [source, setSource] = useState<YaziSource | undefined>(undefined);
	const { data, error, refetch } = useQuery({
		...yaziListQuery(page, source),
		placeholderData: keepPreviousData,
	});
	const table = useTable({
		features,
		columns,
		data: data?.results ?? none,
		getRowId: (row) => String(row.id),
	});
	const pages = data ? Math.ceil(data.count / data.page_size) : 0;

	return (
		<>
			<h1 className="text-2xl font-extrabold">{messages.yazi.heading}</h1>
			<Sheet id="yazi-new" label={messages.yazi.newLabel} className="mt-4">
				<NewYazi />
			</Sheet>
			<Sheet id="yazi-list" label={messages.yazi.listLabel} className="mt-6">
				<fieldset className="flex flex-wrap items-center gap-2">
					<legend className="sr-only">{messages.yazi.sources.label}</legend>
					{sources.map(([value, label]) => (
						<Button
							key={label}
							type="button"
							size="sm"
							variant={source === value ? "default" : "outline"}
							aria-pressed={source === value}
							onClick={() => {
								setSource(value);
								setPage(1);
							}}
						>
							{label}
						</Button>
					))}
				</fieldset>
				{source === "gazette" && (
					<p className="mt-2 text-sm">{messages.yazi.gazetteHint}</p>
				)}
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
				{data?.count === 0 && (
					<p className="mt-6">
						{source === "gazette"
							? messages.yazi.gazetteEmpty
							: messages.yazi.empty}
					</p>
				)}
				{data !== undefined && data.count > 0 && (
					<div className="mt-6">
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
					<div className="mt-4 flex items-center gap-2">
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={page === 1}
							onClick={() => setPage(page - 1)}
						>
							{messages.yazi.previous}
						</Button>
						<span className="text-sm">
							{page} / {Math.max(pages, 1)}
						</span>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={page >= pages}
							onClick={() => setPage(page + 1)}
						>
							{messages.yazi.next}
						</Button>
					</div>
				)}
			</Sheet>
		</>
	);
}

/** A Yazı starts with its title; the rest is written in the editor. */
function NewYazi() {
	const id = useId();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const create = useMutation({
		mutationFn: (title: string) => browserYazilar().create(title),
		onSuccess: async (yazi) => {
			queryClient.removeQueries({ queryKey: yaziListKey });
			await navigate({
				to: "/yonetim/yazilar/$id",
				params: { id: String(yazi.id) },
			});
		},
	});
	const form = useForm({
		defaultValues: { title: "" },
		onSubmit: ({ value }) => {
			if (value.title.trim()) create.mutate(value.title);
		},
	});

	return (
		<form
			method="post"
			onSubmit={(event) => {
				event.preventDefault();
				form.handleSubmit();
			}}
			className="mt-4 flex max-w-xl flex-col gap-2"
		>
			<form.Field name="title">
				{(field) => (
					<>
						<Label htmlFor={id}>{messages.yazi.newTitle}</Label>
						<div className="flex gap-2">
							<Input
								id={id}
								name={field.name}
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(event) => field.handleChange(event.target.value)}
								maxLength={200}
								required
							/>
							<Button type="submit" disabled={create.isPending}>
								{messages.yazi.create}
							</Button>
						</div>
					</>
				)}
			</form.Field>
			{create.error && (
				<p role="alert" className="text-sm font-medium">
					{create.error.message}
				</p>
			)}
		</form>
	);
}
