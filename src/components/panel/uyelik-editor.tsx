import { useForm, useStore } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useBlocker } from "@tanstack/react-router";
import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from "@tanstack/react-table";
import { useId, useMemo, useState } from "react";
import { Sheet } from "#/components/box";
import { UyelikHistory } from "#/components/panel/uyelik-history";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import {
	Command,
	CommandInput,
	CommandItem,
	CommandList,
} from "#/components/ui/command";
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
import { cn } from "#/lib/utils";
import {
	browserUyelik,
	type CountryName,
	foldName,
	type GroupMembers,
	groupHistoryKey,
	groupKey,
	groupQuery,
	type MembersInput,
	type MemberValues,
	memberChanges,
	memberValues,
	overviewKey,
	overviewQuery,
	UyelikError,
} from "#/lib/uyelik";

const t = messages.uyelik;
const k = messages.kalemler;

export function UyelikEditor({ year, group }: { year: number; group: string }) {
	const { data, error, refetch } = useQuery(groupQuery(year, group));

	return (
		<div>
			<Link
				to="/yonetim/uyelikler"
				search={{ yil: year }}
				className="inline-block text-sm underline"
			>
				{t.backToGroups}
			</Link>
			{data ? (
				<>
					<h1 className="mt-2 text-2xl font-extrabold">
						{data.name} <span className="font-mono">({data.code})</span>
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{k.edition}: {data.edition}
						{data.description && ` · ${data.description}`}
					</p>
					<Sheet id="uyelik-members" label={t.membersHeading} className="mt-4">
						<Members
							key={`${year}/${group}`}
							year={year}
							group={group}
							data={data}
						/>
					</Sheet>
					<UyelikHistory key={`${year}/${group}`} year={year} group={group} />
				</>
			) : error ? (
				<p role="alert" className="mt-4">
					{error.message}{" "}
					<button type="button" className="underline" onClick={() => refetch()}>
						{messages.error.retry}
					</button>
				</p>
			) : (
				<output className="mt-4 block text-sm">{k.loading}</output>
			)}
		</div>
	);
}

const features = tableFeatures({});
/** On a phone the note takes a line of its own, under the name and button. */
const PHONE_CELLS: Record<string, string> = {
	name: "max-sm:flex-1",
	note: "max-sm:order-last max-sm:basis-full",
};
const helper = createColumnHelper<typeof features, MemberValues>();

/** Kept in the browser until saved, so one code covers every change at once. */
function Members({
	year,
	group,
	data,
}: {
	year: number;
	group: string;
	data: GroupMembers;
}) {
	const id = useId();
	const queryClient = useQueryClient();
	// What the form started from: only what differs from it is sent.
	const [baseline, setBaseline] = useState(data);
	// Follows the baseline: the form would fall back to older defaults otherwise.
	const defaults = useMemo(
		() => ({ members: memberValues(baseline) }),
		[baseline],
	);
	const form = useForm({ defaultValues: defaults });
	const rows = useStore(form.store, (state) => state.values.members);
	const changes = memberChanges(rows, baseline);
	const dirty = changes.length > 0;
	const [code, setCode] = useState("");
	// The draft may have become the Geçerli Sürüm while the form was open.
	const [codeAsked, setCodeAsked] = useState(false);
	const askCode = codeAsked || (baseline.is_current && dirty);

	const save = useMutation({
		mutationFn: (body: MembersInput) =>
			browserUyelik().update(year, group, body),
		onSuccess: (next) => {
			queryClient.setQueryData(groupKey(year, group), next);
			queryClient.removeQueries({ queryKey: overviewKey(year) });
			queryClient.invalidateQueries({
				queryKey: groupHistoryKey(year, group),
			});
			setBaseline(next);
			form.reset({ members: memberValues(next) });
			setCode("");
			setCodeAsked(false);
		},
		onError: (error) => {
			if (error instanceof UyelikError && error.code === "code_required") {
				setCodeAsked(true);
			}
		},
	});

	useBlocker({
		shouldBlockFn: () => dirty && !window.confirm(k.leave),
		enableBeforeUnload: () => dirty,
	});
	const ready = dirty && !(askCode && !code.trim());
	const editable = baseline.editable;

	// Stable while typing: a new cell function would remount its input.
	const columns = useMemo(() => {
		const saved = new Set(baseline.members.map((member) => member.country));
		const byHand = new Set(
			baseline.members.filter((m) => m.by_hand).map((m) => m.country),
		);
		return helper.columns([
			helper.accessor("name", {
				header: t.country,
				cell: ({ row }) => {
					const { country, name, member } = row.original;
					return (
						<div className="flex flex-wrap items-center gap-2">
							<span className={member ? undefined : "line-through"}>
								{name} <span className="font-mono">({country})</span>
							</span>
							{!saved.has(country) && <Badge>{t.toAdd}</Badge>}
							{!member && <Badge variant="secondary">{t.toRemove}</Badge>}
							{byHand.has(country) && (
								<Badge variant="outline">{k.byHand}</Badge>
							)}
						</div>
					);
				},
			}),
			helper.accessor("note", {
				header: t.note,
				cell: ({ row }) =>
					baseline.editable ? (
						<form.Field name={`members[${row.index}].note`}>
							{(field) => (
								<Input
									aria-label={`${row.original.name} ${t.noteOf}`}
									className="min-w-32"
									maxLength={2000}
									disabled={!row.original.member}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
							)}
						</form.Field>
					) : (
						row.original.note
					),
			}),
			...(baseline.editable
				? [
						helper.display({
							id: "action",
							header: t.action,
							cell: ({ row }) => {
								const { country, name, member } = row.original;
								return (
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => {
											// One not saved yet leaves the list at once.
											if (!saved.has(country)) {
												form.removeFieldValue("members", row.index);
											} else {
												form.setFieldValue(
													`members[${row.index}].member`,
													!member,
												);
											}
										}}
									>
										{member ? t.remove : t.undo}
										<span className="sr-only"> {name}</span>
									</Button>
								);
							},
						}),
					]
				: []),
		]);
	}, [baseline, form]);
	const table = useTable({
		features,
		columns,
		data: rows,
		getRowId: (row) => row.country,
	});

	const add = ({ code, name }: CountryName) => {
		const index = rows.findIndex((row) => row.country === code);
		if (index < 0) {
			// First, where it is seen without scrolling.
			form.insertFieldValue("members", 0, {
				country: code,
				name,
				member: true,
				note: "",
			});
		} else {
			form.setFieldValue(`members[${index}].member`, true);
		}
	};

	return (
		<form
			method="post"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				if (ready && !save.isPending) {
					save.mutate({
						members: changes,
						...(askCode ? { totp: code.trim() } : {}),
					});
				}
			}}
		>
			{!editable && <p className="mb-2 text-sm font-medium">{k.readOnly}</p>}
			<fieldset
				disabled={save.isPending}
				className="flex min-w-0 flex-col gap-4"
			>
				{editable && (
					<AddCountry
						year={year}
						taken={new Set(rows.filter((r) => r.member).map((r) => r.country))}
						onAdd={add}
					/>
				)}
				{rows.length === 0 ? (
					<p className="text-sm">{t.noMembers}</p>
				) : (
					<Table>
						<TableHeader className="max-sm:sr-only">
							{table.getHeaderGroups().map((headers) => (
								<TableRow key={headers.id}>
									{headers.headers.map((header) => (
										<TableHead key={header.id}>
											<table.FlexRender header={header} />
										</TableHead>
									))}
								</TableRow>
							))}
						</TableHeader>
						<TableBody>
							{table.getRowModel().rows.map((row) => (
								<TableRow
									key={row.id}
									className="max-sm:flex max-sm:flex-wrap max-sm:items-center"
								>
									{row.getAllCells().map((cell) => (
										<TableCell
											key={cell.id}
											className={cn(
												"whitespace-normal",
												PHONE_CELLS[cell.column.id],
											)}
										>
											<table.FlexRender cell={cell} />
										</TableCell>
									))}
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
				{editable && (
					<>
						{askCode && (
							<div className="flex flex-col gap-1">
								<Label htmlFor={`${id}-code`}>{k.code}</Label>
								<Input
									id={`${id}-code`}
									inputMode="numeric"
									autoComplete="one-time-code"
									maxLength={20}
									className="max-w-40 font-mono"
									aria-describedby={`${id}-code-note`}
									value={code}
									onChange={(event) => setCode(event.target.value)}
								/>
								<p
									id={`${id}-code-note`}
									className="text-sm text-muted-foreground"
								>
									{t.codeHint}
								</p>
							</div>
						)}
						{save.error && (
							<p role="alert" className="text-sm font-medium">
								{save.error.message}
							</p>
						)}
						<p className="text-sm">{t.saveHint}</p>
						<div className="flex flex-wrap items-center gap-3">
							<Button type="submit" disabled={!ready || save.isPending}>
								{save.isPending ? k.saving : k.save}
							</Button>
							<output className="text-sm">
								{dirty ? k.notSaved : save.isSuccess ? k.saved : ""}
							</output>
						</div>
					</>
				)}
			</fieldset>
		</form>
	);
}

/** Type a name or code; choosing one adds it to the list above the save. */
function AddCountry({
	year,
	taken,
	onAdd,
}: {
	year: number;
	taken: Set<string>;
	onAdd: (country: CountryName) => void;
}) {
	const [typed, setTyped] = useState("");
	const { data, error, refetch } = useQuery(overviewQuery(year));
	const wanted = foldName(typed.trim());
	const found = wanted
		? (data?.countries ?? []).filter(
				({ code, name }) =>
					!taken.has(code) &&
					(foldName(name).includes(wanted) || foldName(code) === wanted),
			)
		: [];

	return (
		<div>
			<p aria-hidden="true" className="text-sm font-medium">
				{t.addHeading}
			</p>
			<Command shouldFilter={false} label={t.addHeading}>
				<CommandInput
					value={typed}
					onValueChange={setTyped}
					placeholder={t.addSearch}
					className="mt-1 h-9 w-full max-w-sm rounded-md border border-input bg-transparent px-3 text-sm"
				/>
				<CommandList className="max-h-48 max-w-sm overflow-y-auto">
					{found.map((country) => (
						<CommandItem
							key={country.code}
							value={country.code}
							onSelect={() => {
								onAdd(country);
								setTyped("");
							}}
						>
							{country.name} ({country.code})
						</CommandItem>
					))}
				</CommandList>
			</Command>
			{error && (
				<p role="alert" className="mt-1 text-sm">
					{error.message}{" "}
					<button type="button" className="underline" onClick={() => refetch()}>
						{messages.error.retry}
					</button>
				</p>
			)}
			{wanted && data && found.length === 0 && (
				<output className="mt-1 block text-sm">{t.noMatch}</output>
			)}
		</div>
	);
}
