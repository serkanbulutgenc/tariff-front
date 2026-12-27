import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { useId, useMemo } from "react";
import { Sheet } from "#/components/box";
import { editionLabel } from "#/components/panel/kalem-list";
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
import { tarifeQuery } from "#/lib/tarife";
import {
	type GroupSummary,
	overviewQuery,
	type UyelikSearch,
} from "#/lib/uyelik";

const t = messages.uyelik;
const features = tableFeatures({});
const helper = createColumnHelper<typeof features, GroupSummary>();
const none: GroupSummary[] = [];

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

/** The Menşe Grubu of one Cetvel Sürümü; each opens its member list. */
export function UyelikList({ search }: { search: UyelikSearch }) {
	const id = useId();
	const navigate = useNavigate();
	const { data, error, refetch } = useQuery(tarifeQuery());
	const editions = data?.editions ?? [];
	const year =
		search.yil ??
		(editions.find((edition) => edition.is_current) ?? editions[0])?.year;

	return (
		<>
			<h1 className="text-2xl font-extrabold">{t.heading}</h1>
			<p className="mt-2 text-sm">{t.intro}</p>
			{error && <Failure error={error} retry={() => refetch()} />}
			{data && year === undefined && (
				<p className="mt-4">{messages.tarife.noEditions}</p>
			)}
			{data && year !== undefined && (
				<>
					<Sheet id="uyelik-edition" label={t.editionHeading} className="mt-4">
						<div className="flex flex-col gap-1">
							<Label htmlFor={`${id}-year`}>{messages.kalemler.edition}</Label>
							<Select
								value={String(year)}
								onValueChange={(value) => {
									// Radix reports "" while its items are not there yet.
									if (value) {
										navigate({
											to: "/yonetim/uyelikler",
											search: { yil: Number(value) },
										});
									}
								}}
							>
								<SelectTrigger id={`${id}-year`} className="self-start">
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
					</Sheet>
					<Groups year={year} />
				</>
			)}
		</>
	);
}

function Groups({ year }: { year: number }) {
	const { data, error, refetch } = useQuery(overviewQuery(year));
	const editable = data?.editable;
	const columns = useMemo(
		() =>
			helper.columns([
				helper.accessor("name", {
					header: t.group,
					cell: ({ row }) => (
						<Link
							to="/yonetim/uyelikler"
							search={{ yil: year, grup: row.original.code }}
							className="underline underline-offset-4"
						>
							{row.original.name} ({row.original.code})
							<span className="sr-only">
								{" "}
								{editable ? messages.kalemler.edit : messages.kalemler.view}
							</span>
						</Link>
					),
				}),
				helper.accessor("members", { header: t.count }),
			]),
		[year, editable],
	);
	const table = useTable({
		features,
		columns,
		data: data?.groups ?? none,
		getRowId: (row) => row.code,
	});

	return (
		<Sheet id="uyelik-groups" label={t.groupsHeading} className="mt-4">
			{error && <Failure error={error} retry={() => refetch()} />}
			{!data && !error && (
				<output className="text-sm">{messages.kalemler.loading}</output>
			)}
			{data && !data.editable && (
				<p className="mb-2 text-sm font-medium">{messages.kalemler.readOnly}</p>
			)}
			{data?.groups.length === 0 && <p className="text-sm">{t.noGroups}</p>}
			{data && data.groups.length > 0 && (
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((group) => (
							<TableRow key={group.id}>
								{group.headers.map((header) => (
									<TableHead key={header.id}>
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
									<TableCell key={cell.id} className="whitespace-normal">
										<table.FlexRender cell={cell} />
									</TableCell>
								))}
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</Sheet>
	);
}
