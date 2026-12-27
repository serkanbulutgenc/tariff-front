import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { useState } from "react";
import {
	CancelJob,
	JobState,
	jobName,
	Problem,
	Report,
} from "#/components/panel/tarife-job";
import { date, FILES, Section } from "#/components/panel/tarife-shared";
import { Button } from "#/components/ui/button";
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
	formatSize,
	isActive,
	type Overview,
	type TarifeJob,
	tarifeKey,
	type Upload,
} from "#/lib/tarife";

const t = messages.tarife;

/** Past uploads and jobs, out of the way until asked for. */
export function History({ data }: { data: Overview }) {
	return (
		<details className="mt-6">
			<summary className="cursor-pointer py-2 font-semibold">
				{t.history}
			</summary>
			<Uploads uploads={data.uploads} jobs={data.jobs} />
			<Jobs jobs={data.jobs} />
		</details>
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

/** The columns that fit only a wide screen; a phone shows them under the first column. */
const wideOnlyJobs = new Set(["id", "created_at"]);
const wideOnlyUploads = new Set([
	"tree_size",
	"rates_size",
	"groups_size",
	"items_size",
	"members_size",
]);
const wide = (set: Set<string>, id: string) =>
	set.has(id) ? "hidden md:table-cell" : undefined;

const jobFeatures = tableFeatures({});
const jobHelper = createColumnHelper<typeof jobFeatures, TarifeJob>();

function Jobs({ jobs }: { jobs: TarifeJob[] }) {
	const [open, setOpen] = useState<number | null>(null);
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
					{jobName(row.original)}
					<span className="mt-1 block text-xs text-muted-foreground md:hidden">
						{date(row.original.created_at)}
					</span>
				</>
			),
		}),
		jobHelper.accessor("state", {
			header: messages.uyeler.status,
			cell: ({ row }) => <JobState job={row.original} />,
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
					<CancelJob job={row.original} />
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
			{open !== null && <Report id={open} />}
		</Section>
	);
}
