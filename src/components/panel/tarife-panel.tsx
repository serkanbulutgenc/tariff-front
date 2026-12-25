import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { type ReactNode, useId, useState } from "react";
import { type Copy, Sheet } from "#/components/box";
import { PublishDialog } from "#/components/panel/yayin-dialog";
import { Badge } from "#/components/ui/badge";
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
import { messages } from "#/lib/messages";
import {
	browserTarife,
	type FileKind,
	formatSize,
	isActive,
	type Overview,
	type RunKind,
	type TarifeJob,
	tarifeJobQuery,
	tarifeKey,
	tarifeQuery,
	type Upload,
	wasTried,
} from "#/lib/tarife";

const t = messages.tarife;
const dates = new Intl.DateTimeFormat("tr-TR", {
	dateStyle: "medium",
	timeStyle: "short",
});
const date = (value: string | null | undefined) =>
	value ? dates.format(new Date(value)) : t.none;
const FILES: FileKind[] = ["tree", "rates", "groups", "items"];

function Problem({ error }: { error: Error | null }) {
	return error ? (
		<p role="alert" className="mt-2 text-sm font-medium">
			{error.message}
		</p>
	) : null;
}

function Section({
	title,
	copy,
	children,
}: {
	title: string;
	copy?: Copy;
	children: ReactNode;
}) {
	const id = useId();
	return (
		<Sheet id={id} label={title} copy={copy} className="mt-6">
			{children}
		</Sheet>
	);
}

/** Uploading, trying and importing; what is shown follows the server. */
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
			{data?.jobs.some(isActive) && (
				<output className="mt-4 block max-w-[70ch] rounded-md border border-border bg-copy-pink p-3 text-sm">
					{t.busyNote}
				</output>
			)}
			{data && (
				<>
					<Editions editions={data.editions} busy={data.jobs.some(isActive)} />
					<UploadForm limits={data.limits} />
					<Uploads uploads={data.uploads} jobs={data.jobs} />
					<RunForm data={data} />
					<Jobs jobs={data.jobs} />
				</>
			)}
		</>
	);
}

function Editions({
	editions,
	busy,
}: {
	editions: Overview["editions"];
	busy: boolean;
}) {
	return (
		<Section title={t.editions}>
			{editions.length === 0 ? (
				<p className="mt-2">{t.noEditions}</p>
			) : (
				<ul className="mt-2 flex flex-wrap gap-3">
					{editions.map((edition) => (
						<li key={edition.year} className="flex items-center gap-2">
							<Badge variant={edition.is_current ? "default" : "secondary"}>
								{edition.year}:{" "}
								{edition.is_current
									? t.current
									: edition.published
										? t.published
										: t.draft}
							</Badge>
							{!edition.is_current && (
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
		</Section>
	);
}

function UploadForm({ limits }: { limits: Overview["limits"] }) {
	const id = useId();
	const queryClient = useQueryClient();
	// A new key empties the file inputs, which React cannot set.
	const [round, setRound] = useState(0);
	const send = useMutation({
		mutationFn: (files: Partial<Record<FileKind, File>>) =>
			browserTarife().upload(files),
		onSuccess: () => setRound((n) => n + 1),
		onSettled: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});
	const [none, setNone] = useState(false);
	const form = useForm({
		defaultValues: {} as Partial<Record<FileKind, File>>,
		onSubmit: ({ value }) => {
			const chosen = Object.values(value).some(Boolean);
			setNone(!chosen);
			if (chosen) send.mutate(value);
		},
	});

	return (
		<Section title={t.uploadHeading}>
			<p className="mt-2 text-sm">
				{t.uploadHint}{" "}
				{FILES.map((kind) => `${kind}: ${formatSize(limits[kind])}`).join(", ")}
			</p>
			<form
				key={round}
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					form.handleSubmit();
				}}
				className="mt-4 flex max-w-xl flex-col gap-3"
			>
				{FILES.map((kind) => (
					<form.Field key={kind} name={kind}>
						{(field) => (
							<div className="flex flex-col gap-1">
								<Label htmlFor={`${id}-${kind}`}>{t.fileLabels[kind]}</Label>
								<Input
									id={`${id}-${kind}`}
									name={kind}
									type="file"
									accept={kind === "tree" ? ".json" : ".csv"}
									onBlur={field.handleBlur}
									onChange={(event) =>
										field.handleChange(event.target.files?.[0])
									}
								/>
							</div>
						)}
					</form.Field>
				))}
				<div>
					<Button type="submit" disabled={send.isPending}>
						{send.isPending ? t.uploading : t.upload}
					</Button>
				</div>
				{none && !send.isPending && (
					<p role="alert" className="text-sm font-medium">
						{t.pickFile}
					</p>
				)}
				<Problem error={send.error} />
				{send.isSuccess && <output className="text-sm">{t.uploaded}</output>}
			</form>
		</Section>
	);
}

const uploadFeatures = tableFeatures({});
const uploadHelper = createColumnHelper<typeof uploadFeatures, Upload>();

function Uploads({ uploads, jobs }: { uploads: Upload[]; jobs: TarifeJob[] }) {
	const queryClient = useQueryClient();
	const remove = useMutation({
		mutationFn: (id: number) => browserTarife().removeUpload(id),
		onSettled: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});
	const columns = uploadHelper.columns([
		uploadHelper.accessor("id", {
			header: t.uploadNo,
			cell: (c) => `#${c.getValue()}`,
		}),
		uploadHelper.accessor("created_at", {
			header: t.uploadedAt,
			cell: ({ row }) => (
				<>
					{date(row.original.created_at)}
					<span className="mt-1 block text-xs text-muted-foreground md:hidden">
						{FILES.map(
							(kind) =>
								`${t.fileLabels[kind].split(" (")[0]}: ${formatSize(row.original[`${kind}_size`])}`,
						).join(" · ")}
					</span>
				</>
			),
		}),
		...FILES.map((kind) =>
			uploadHelper.accessor(`${kind}_size`, {
				header: t.fileLabels[kind],
				cell: ({ getValue }) => formatSize(getValue()),
			}),
		),
		uploadHelper.display({
			id: "actions",
			header: messages.uyeler.actions,
			cell: ({ row }) => (
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={
						remove.isPending ||
						jobs.some(
							(job) => job.upload_id === row.original.id && isActive(job),
						)
					}
					aria-label={`${t.remove}: ${t.uploadNo} #${row.original.id}`}
					onClick={() => remove.mutate(row.original.id)}
				>
					{t.remove}
				</Button>
			),
		}),
	]);
	const table = useTable({
		features: uploadFeatures,
		columns,
		data: uploads,
		getRowId: (row) => String(row.id),
	});

	return (
		<Section title={t.kept}>
			{uploads.length === 0 ? (
				<p className="mt-2">{t.noUploads}</p>
			) : (
				<div className="mt-2">
					<Table>
						<TableHeader>
							{table.getHeaderGroups().map((group) => (
								<TableRow key={group.id}>
									{group.headers.map((header) => (
										<TableHead
											key={header.id}
											className={wide(wideOnlyUploads, header.column.id)}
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
											className={wide(wideOnlyUploads, cell.column.id)}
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
			<Problem error={remove.error} />
		</Section>
	);
}

function RunForm({ data }: { data: Overview }) {
	const id = useId();
	const queryClient = useQueryClient();
	const busy = data.jobs.some(isActive);
	// What was chosen, if it is still there; else the newest upload.
	const effective = (chosen: string) =>
		data.uploads.some((upload) => String(upload.id) === chosen)
			? chosen
			: String(data.uploads[0]?.id ?? "");
	const form = useForm({
		defaultValues: {
			upload: "",
			kind: "tree" as RunKind,
			year: String(new Date().getFullYear() + 1),
		},
		onSubmit: () => undefined,
	});
	const start = useMutation({
		mutationFn: (dryRun: boolean) => {
			const { upload, kind, year } = form.state.values;
			return browserTarife().start({
				upload: Number(effective(upload)),
				kind,
				year: Number(year),
				dryRun,
			});
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});

	return (
		<Section title={t.runHeading} copy="green">
			<p className="mt-2 max-w-2xl text-sm">{t.runHint}</p>
			<form
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					start.mutate(true);
				}}
				className="mt-4 flex max-w-xl flex-col gap-3"
			>
				<form.Field name="upload">
					{(field) => (
						<div className="flex flex-col gap-1">
							<Label htmlFor={`${id}-upload`}>{t.chooseUpload}</Label>
							<Select
								value={field.state.value}
								onValueChange={field.handleChange}
							>
								<SelectTrigger id={`${id}-upload`}>
									<SelectValue placeholder={t.noUploads} />
								</SelectTrigger>
								<SelectContent>
									{data.uploads.map((upload) => (
										<SelectItem key={upload.id} value={String(upload.id)}>
											{t.uploadNo} #{upload.id} ({date(upload.created_at)})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}
				</form.Field>
				<form.Field name="kind">
					{(field) => (
						<div className="flex flex-col gap-1">
							<Label htmlFor={`${id}-kind`}>{t.operation}</Label>
							<Select
								value={field.state.value}
								onValueChange={(value) => field.handleChange(value as RunKind)}
							>
								<SelectTrigger id={`${id}-kind`}>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="tree">{t.kinds.tree}</SelectItem>
									<SelectItem value="rates">{t.kinds.rates}</SelectItem>
									<SelectItem value="items">{t.kinds.items}</SelectItem>
								</SelectContent>
							</Select>
						</div>
					)}
				</form.Field>
				<form.Field name="year">
					{(field) => (
						<div className="flex flex-col gap-1">
							<Label htmlFor={`${id}-year`}>{t.year}</Label>
							<Input
								id={`${id}-year`}
								name="year"
								type="number"
								inputMode="numeric"
								min={2000}
								max={2200}
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(event) => field.handleChange(event.target.value)}
							/>
						</div>
					)}
				</form.Field>
				<form.Subscribe selector={(state) => state.values}>
					{(values) => {
						const upload = Number(effective(values.upload));
						const year = Number(values.year);
						const ready =
							Number.isInteger(upload) && upload > 0 && Number.isInteger(year);
						const tried =
							ready && wasTried(data.jobs, upload, values.kind, year);
						const items = values.kind === "items";
						// Only the item fields may go into the Geçerli Sürüm.
						const current =
							items &&
							data.editions.some((e) => e.is_current && e.year === year);
						return (
							<div className="flex flex-wrap gap-2">
								{items && (
									<p className="w-full max-w-2xl text-sm">{t.itemsHint}</p>
								)}
								<Button
									type="submit"
									disabled={!ready || busy || start.isPending}
								>
									{t.dryRun}
								</Button>
								<Button
									type="button"
									variant="outline"
									disabled={!tried || busy || start.isPending}
									onClick={() => start.mutate(false)}
								>
									{current ? t.importCurrent : t.importDraft}
								</Button>
							</div>
						);
					}}
				</form.Subscribe>
				<Problem error={start.error} />
			</form>
		</Section>
	);
}

/** A job's state at a glance: waiting is plain, running is filled, done is green, failed is red. */
const stateClass: Record<TarifeJob["state"], string> = {
	queued: "border-input bg-card text-foreground",
	running: "border-transparent bg-primary text-primary-foreground",
	succeeded: "border-transparent bg-copy-green text-foreground",
	failed: "border-destructive bg-card font-semibold text-destructive",
};

/** The columns that fit only a wide screen; a phone shows them under the first column. */
const wideOnlyJobs = new Set(["id", "created_at"]);
const wideOnlyUploads = new Set([
	"tree_size",
	"rates_size",
	"groups_size",
	"items_size",
]);
const wide = (set: Set<string>, id: string) =>
	set.has(id) ? "hidden md:table-cell" : undefined;

const jobFeatures = tableFeatures({});
const jobHelper = createColumnHelper<typeof jobFeatures, TarifeJob>();

function Jobs({ jobs }: { jobs: TarifeJob[] }) {
	const queryClient = useQueryClient();
	const [open, setOpen] = useState<number | null>(null);
	const cancel = useMutation({
		mutationFn: (id: number) => browserTarife().cancel(id),
		onSettled: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});
	const columns = jobHelper.columns([
		jobHelper.accessor("id", {
			header: t.jobNo,
			cell: (c) => `#${c.getValue()}`,
		}),
		jobHelper.display({
			id: "what",
			header: t.what,
			cell: ({ row }) => (
				<>
					<span className="font-mono md:hidden">#{row.original.id} </span>
					{row.original.kind === "publish" || row.original.kind === "rollback"
						? `${t.kinds[row.original.kind]} ${row.original.year}`
						: `${t.kinds[row.original.kind]} ${row.original.year}, ${
								row.original.dry_run ? t.dryRunKind : t.importKind
							}`}
					<span className="mt-1 block text-xs text-muted-foreground md:hidden">
						{date(row.original.created_at)}
					</span>
				</>
			),
		}),
		jobHelper.accessor("state", {
			header: messages.uyeler.status,
			cell: ({ row }) => (
				<span className="flex flex-col gap-1">
					<Badge variant="outline" className={stateClass[row.original.state]}>
						{t.states[row.original.state]}
					</Badge>
					{row.original.step && isActive(row.original) && (
						<span className="text-sm">
							{t.step}: {row.original.step}
						</span>
					)}
					{row.original.error && (
						<span role="alert" className="text-sm">
							{row.original.error}
						</span>
					)}
					{row.original.dump && (
						<span className="text-sm break-all">
							{t.dump}: {row.original.dump}
						</span>
					)}
				</span>
			),
		}),
		jobHelper.accessor("created_at", {
			header: t.uploadedAt,
			cell: ({ getValue }) => date(getValue()),
		}),
		jobHelper.display({
			id: "actions",
			header: messages.uyeler.actions,
			cell: ({ row }) => (
				<div className="flex flex-wrap gap-2">
					{row.original.has_report && (
						<Button
							type="button"
							variant="outline"
							size="sm"
							aria-expanded={open === row.original.id}
							aria-label={`${open === row.original.id ? t.hideReport : t.showReport}: ${t.jobNo} #${row.original.id}`}
							onClick={() =>
								setOpen(open === row.original.id ? null : row.original.id)
							}
						>
							{open === row.original.id ? t.hideReport : t.showReport}
						</Button>
					)}
					{row.original.state === "queued" && (
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={cancel.isPending}
							aria-label={`${t.cancel}: ${t.jobNo} #${row.original.id}`}
							onClick={() => cancel.mutate(row.original.id)}
						>
							{t.cancel}
						</Button>
					)}
				</div>
			),
		}),
	]);
	const table = useTable({
		features: jobFeatures,
		columns,
		data: jobs,
		getRowId: (row) => String(row.id),
	});

	return (
		<Section title={t.jobsHeading}>
			{jobs.length === 0 ? (
				<p className="mt-2">{t.noJobs}</p>
			) : (
				<div className="mt-2" aria-live="polite">
					<Table>
						<TableHeader>
							{table.getHeaderGroups().map((group) => (
								<TableRow key={group.id}>
									{group.headers.map((header) => (
										<TableHead
											key={header.id}
											className={wide(wideOnlyJobs, header.column.id)}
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
											className={wide(wideOnlyJobs, cell.column.id)}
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
			<Problem error={cancel.error} />
			{open !== null && <Report id={open} />}
		</Section>
	);
}

function Report({ id }: { id: number }) {
	const { data, error } = useQuery(tarifeJobQuery(id));

	return (
		<section className="mt-4" aria-label={`${t.reportOf} #${id}`}>
			<h3 className="font-semibold">
				{t.reportOf} ({t.jobNo} #{id})
			</h3>
			<Problem error={error} />
			{data && (
				<pre className="mt-2 max-h-96 overflow-auto rounded-md border p-3 text-sm whitespace-pre-wrap">
					{data.report || t.noReport}
				</pre>
			)}
		</section>
	);
}
