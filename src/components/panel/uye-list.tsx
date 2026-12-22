import { useForm } from "@tanstack/react-form";
import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { useId, useState } from "react";
import { Sheet } from "#/components/box";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "#/components/ui/alert-dialog";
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
	browserUyeler,
	type Uye,
	uyeListKey,
	uyeListQuery,
} from "#/lib/uyeler";

const dates = new Intl.DateTimeFormat("tr-TR", {
	dateStyle: "medium",
	timeStyle: "short",
});
const date = (value: string | null) =>
	value ? dates.format(new Date(value)) : messages.uyeler.never;

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, Uye>();
const columns = helper.columns([
	helper.accessor("email", {
		header: messages.auth.email,
		cell: ({ row }) => (
			<>
				<span className="break-words">{row.original.email}</span>
				<span className="mt-1 block md:hidden">
					<Badge
						variant={row.original.status === "active" ? "default" : "secondary"}
					>
						{messages.uyeler.statuses[row.original.status]}
					</Badge>
				</span>
			</>
		),
	}),
	helper.accessor("joined_at", {
		header: messages.uyeler.joinedAt,
		cell: ({ getValue }) => date(getValue()),
	}),
	helper.accessor("last_login", {
		header: messages.uyeler.lastLogin,
		cell: ({ getValue }) => date(getValue()),
	}),
	helper.accessor("status", {
		header: messages.uyeler.status,
		cell: ({ getValue }) => (
			<Badge variant={getValue() === "active" ? "default" : "secondary"}>
				{messages.uyeler.statuses[getValue()]}
			</Badge>
		),
	}),
	helper.display({
		id: "actions",
		header: messages.uyeler.actions,
		cell: ({ row }) => <Actions uye={row.original} />,
	}),
]);
const none: Uye[] = [];
/** The dates that fit only a wide screen. */
const wideOnly = new Set(["joined_at", "last_login", "status"]);
const wideClass = (id: string) =>
	wideOnly.has(id) ? "hidden md:table-cell" : undefined;

/** Searching and the pages are the server's; the term never goes into a URL. */
export function UyeList() {
	const [{ q, page }, setSearch] = useState({ q: "", page: 1 });
	const { data, error, refetch } = useQuery({
		...uyeListQuery(q, page),
		placeholderData: keepPreviousData,
	});
	const table = useTable({
		features,
		columns,
		data: data?.results ?? none,
		getRowId: (row) => String(row.id),
	});
	const pages = data ? Math.max(Math.ceil(data.count / data.page_size), 1) : 1;

	// The last Üye of the last page was deleted.
	if (data && page > pages) setSearch({ q, page: pages });

	return (
		<>
			<h1 className="text-2xl font-extrabold">{messages.uyeler.heading}</h1>
			<Sheet id="uye-list" label={messages.uyeler.listLabel} className="mt-4">
				<SearchForm onSearch={(next) => setSearch({ q: next, page: 1 })} />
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
					<>
						<output className="mt-4 block text-sm">
							{data.count === 0
								? messages.uyeler.empty
								: `${data.count} ${messages.uyeler.count}`}
						</output>
						{data.count > 0 && (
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
						{pages > 1 && (
							<nav
								aria-label={messages.search.pagination}
								className="mt-4 flex items-center gap-3"
							>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={page === 1}
									onClick={() => setSearch({ q, page: page - 1 })}
								>
									{messages.search.previous}
								</Button>
								<span className="text-sm">
									{messages.search.page} {page} / {pages}
								</span>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={page >= pages}
									onClick={() => setSearch({ q, page: page + 1 })}
								>
									{messages.search.next}
								</Button>
							</nav>
						)}
					</>
				)}
			</Sheet>
		</>
	);
}

function SearchForm({ onSearch }: { onSearch: (q: string) => void }) {
	const id = useId();
	const form = useForm({
		defaultValues: { q: "" },
		onSubmit: ({ value }) => onSearch(value.q.trim()),
	});

	return (
		<search>
			<form
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					form.handleSubmit();
				}}
				className="mt-4 flex max-w-xl flex-col gap-2"
			>
				<form.Field name="q">
					{(field) => (
						<>
							<Label htmlFor={id}>{messages.uyeler.searchLabel}</Label>
							<div className="flex gap-2">
								<Input
									id={id}
									name={field.name}
									type="search"
									autoComplete="off"
									maxLength={254}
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

/** Disabling can be undone; deleting cannot, so it asks first. */
function Actions({ uye }: { uye: Uye }) {
	const queryClient = useQueryClient();
	const disabled = uye.status === "disabled";
	const change = useMutation({
		mutationFn: async (action: "disable" | "enable" | "remove") => {
			await browserUyeler()[action](uye.id);
		},
		// Also after a failure: the row may be out of date.
		onSettled: () => queryClient.invalidateQueries({ queryKey: uyeListKey }),
	});
	const named = (action: string) => `${action}: ${uye.email}`;
	const toggle = disabled ? messages.uyeler.enable : messages.uyeler.disable;

	return (
		<div className="flex flex-wrap items-center gap-2">
			<Button
				type="button"
				variant="outline"
				size="sm"
				disabled={change.isPending}
				aria-label={named(toggle)}
				onClick={() => change.mutate(disabled ? "enable" : "disable")}
			>
				{toggle}
			</Button>
			<AlertDialog>
				<AlertDialogTrigger asChild>
					<Button
						type="button"
						variant="destructive"
						size="sm"
						disabled={change.isPending}
						aria-label={named(messages.uyeler.delete)}
					>
						{messages.uyeler.delete}
					</Button>
				</AlertDialogTrigger>
				<AlertDialogContent>
					<AlertDialogTitle>{messages.uyeler.deleteTitle}</AlertDialogTitle>
					<AlertDialogDescription>
						<span className="break-all">{uye.email}</span>:{" "}
						{messages.uyeler.deleteWarning}
					</AlertDialogDescription>
					<AlertDialogFooter>
						<AlertDialogCancel>{messages.account.cancel}</AlertDialogCancel>
						<AlertDialogAction onClick={() => change.mutate("remove")}>
							{messages.uyeler.confirmDelete}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
			{change.error && (
				<p role="alert" className="text-sm font-medium">
					{change.error.message}
				</p>
			)}
		</div>
	);
}
