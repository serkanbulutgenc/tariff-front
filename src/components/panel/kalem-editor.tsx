import { useForm, useStore } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useBlocker } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Sheet } from "#/components/box";
import { Markdown } from "#/components/markdown/markdown";
import { KalemHistory } from "#/components/panel/kalem-history";
import { itemLabel } from "#/components/panel/kalem-list";
import { YaziBody } from "#/components/panel/yazi-body";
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
import { Textarea } from "#/components/ui/textarea";
import { useAtiflar } from "#/lib/atif-query";
import {
	browserKalemler,
	changes,
	editNote,
	formValues,
	historyKey,
	type Item,
	type ItemInput,
	type ItemValues,
	itemKey,
	itemListKey,
	itemName,
	itemQuery,
	itemTreeKey,
	KalemError,
	type ListSearch,
	limitProblem,
	nameProblem,
	needsCode,
	type RateRow,
	rateProblem,
	UNITS,
	type Unit,
} from "#/lib/kalemler";
import { messages } from "#/lib/messages";
import { fullDefinition } from "#/lib/tariff";
import { withTitle } from "#/lib/titles";

const t = messages.kalemler;
/** The choice list cannot hold empty text. "Birim yok" is a unit of its own. */
const NOT_FILLED = "not-filled";
/** One row per Menşe Grubu; on a phone the name takes a line of its own. */
const RATE_COLUMNS =
	"grid-cols-[5rem_minmax(0,1fr)_5rem] gap-2 sm:grid-cols-[minmax(0,14rem)_5rem_minmax(0,1fr)_5rem]";
const RATE_PARTS = [
	["rate", t.percent],
	["raw", t.rateText],
	["emy_rate", t.emy],
] as const;

export function KalemEditor({
	year,
	kalem,
	search,
}: {
	year: number;
	kalem: string;
	search: ListSearch;
}) {
	const { data, error, refetch } = useQuery(itemQuery(year, kalem));

	return (
		<div>
			<Link
				to="/yonetim/kalemler"
				search={{ ...search, yil: year }}
				className="inline-block text-sm underline"
			>
				{t.backToList}
			</Link>
			{data ? (
				<Editor
					key={`${year}/${kalem}`}
					year={year}
					kalem={kalem}
					item={data}
				/>
			) : error ? (
				<p role="alert" className="mt-4">
					{error.message}{" "}
					<button type="button" className="underline" onClick={() => refetch()}>
						{messages.error.retry}
					</button>
				</p>
			) : (
				<output className="mt-4 block text-sm">{t.loading}</output>
			)}
		</div>
	);
}

function Editor({
	year,
	kalem,
	item,
}: {
	year: number;
	kalem: string;
	item: Item;
}) {
	const ancestors = item.ancestors.map(withTitle);

	return (
		<>
			<h1 className="mt-2 text-2xl font-extrabold">
				<span className="font-mono">{itemLabel(item)}</span> {itemName(item)}
			</h1>
			<p className="mt-1 text-sm text-muted-foreground">
				{t.edition}: {item.edition}
				{ancestors.length > 0 &&
					` · ${fullDefinition(ancestors, itemName(item))}`}
			</p>
			<p className="mt-2 text-sm">{editNote(item)}</p>
			<Sheet id="kalem-fields" label={t.fieldsHeading} className="mt-4">
				{item.editable ? (
					<EditForm year={year} kalem={kalem} item={item} />
				) : (
					<ReadOnly item={item} />
				)}
			</Sheet>
			<KalemHistory year={year} kalem={kalem} />
		</>
	);
}

/** The item itself, whose mentions in its Açıklama are not links. */
const selfOf = (item: Item) => ({
	code: item.code ?? undefined,
	section: item.section_no ?? undefined,
});

/** Says that imports leave this field as the Yönetici set it. */
function ByHand({ on }: { on: boolean }) {
	return on ? <Badge variant="outline">{t.byHand}</Badge> : null;
}

function ReadOnly({ item }: { item: Item }) {
	const rows: [string, boolean, string | null][] =
		item.level === "gtip"
			? [
					[t.fields.unit, item.by_hand.unit, item.unit],
					[
						t.fields.legal_limit,
						item.by_hand.legal_limit,
						item.legal_limit?.replace(".", ",") ?? null,
					],
				]
			: [];

	const atiflar = useAtiflar(item.description);

	return (
		<>
			<p className="text-sm font-medium">{t.readOnly}</p>
			<h3 className="mt-4 flex flex-wrap items-center gap-2 font-semibold">
				{t.fields.description}
				<ByHand on={item.by_hand.description} />
			</h3>
			{item.description ? (
				<Markdown
					source={item.description}
					atiflar={atiflar}
					self={selfOf(item)}
				/>
			) : (
				<p className="mt-1">{t.notFilled}</p>
			)}
			{rows.length > 0 && (
				<dl className="mt-4 flex flex-col gap-2">
					{rows.map(([label, byHand, value]) => (
						<div key={label} className="flex flex-wrap items-center gap-2">
							<dt className="font-semibold">{label}:</dt>
							<dd>{value ?? t.notFilled}</dd>
							<ByHand on={byHand} />
						</div>
					))}
				</dl>
			)}
			{item.rates && item.rates.length > 0 && (
				<>
					<h3 className="mt-4 font-semibold">{t.ratesHeading}</h3>
					<ul className="mt-1 flex flex-col gap-2">
						{item.rates.map((row) => (
							<li key={row.group} className="flex flex-wrap items-center gap-2">
								<span className="font-semibold">{row.group_name}:</span>
								<span>{rateSummary(row)}</span>
								<ByHand on={row.by_hand} />
							</li>
						))}
					</ul>
				</>
			)}
		</>
	);
}

function rateSummary(row: RateRow): string {
	if (row.calculable === null) return t.noRate;
	const percent = (value: string) => `%${value.replace(".", ",")}`;
	const text = row.calculable ? percent(row.rate ?? "") : (row.raw ?? "");
	return row.emy_rate ? `${text}, EMY ${percent(row.emy_rate)}` : text;
}

type Write = { body: ItemInput; typed: ItemValues };

/**
 * Saved on request only: a save is live in the Geçerli Sürüm, and the field
 * becomes an Elle Düzeltme that imports no longer replace.
 */
function EditForm({
	year,
	kalem,
	item,
}: {
	year: number;
	kalem: string;
	item: Item;
}) {
	const id = useId();
	const queryClient = useQueryClient();
	// What the form started from: only what differs from it is sent, so that
	// another Yönetici's change to another field is not undone.
	const [baseline, setBaseline] = useState(item);
	const [initial] = useState(() => formValues(item));
	const form = useForm({ defaultValues: initial });
	const values = useStore(form.store, (state) => state.values);
	const gtip = item.level === "gtip";
	const badName = nameProblem(values.name);
	const badLimit = gtip ? limitProblem(values.legal_limit) : undefined;
	const badRates = values.rates.map((typed, index) => {
		const row = baseline.rates?.[index];
		return row && rateProblem(typed, row);
	});
	const invalid = Boolean(badName || badLimit || badRates.some(Boolean));
	const body = changes(values, baseline);
	const dirty = Object.keys(body).length > 0;
	const [code, setCode] = useState("");
	// The draft may have become the Geçerli Sürüm while the form was open.
	const [codeAsked, setCodeAsked] = useState(false);
	const askCode = codeAsked || needsCode(body, baseline);

	const save = useMutation({
		mutationFn: ({ body }: Write) =>
			browserKalemler().update(year, kalem, body),
		onSuccess: (next, { typed }) => {
			queryClient.setQueryData(itemKey(year, kalem), next);
			queryClient.removeQueries({ queryKey: itemListKey });
			queryClient.removeQueries({ queryKey: itemTreeKey });
			queryClient.invalidateQueries({ queryKey: historyKey(year, kalem) });
			// Unless it has been typed in since, a field shows what was kept.
			const kept = formValues(next);
			for (const name of [
				"name",
				"description",
				"unit",
				"legal_limit",
			] as const) {
				if (form.getFieldValue(name) === typed[name]) {
					form.setFieldValue(name, kept[name]);
				}
			}
			kept.rates.forEach((row, index) => {
				const now = form.getFieldValue(`rates[${index}]`);
				if (JSON.stringify(now) === JSON.stringify(typed.rates[index])) {
					form.setFieldValue(`rates[${index}]`, row);
				}
			});
			setBaseline(next);
			setCode("");
			setCodeAsked(false);
		},
		onError: (error) => {
			if (error instanceof KalemError && error.code === "code_required") {
				setCodeAsked(true);
			}
		},
	});

	useBlocker({
		shouldBlockFn: () => (dirty || invalid) && !window.confirm(t.leave),
		enableBeforeUnload: () => dirty || invalid,
	});
	const ready = dirty && !invalid && !(askCode && !code.trim());

	return (
		<form
			method="post"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				if (ready && !save.isPending) {
					save.mutate({
						body: askCode ? { ...body, totp: code.trim() } : body,
						typed: values,
					});
				}
			}}
			className="flex flex-col gap-4"
		>
			<form.Field name="name">
				{(field) => (
					<div className="flex flex-col gap-2">
						<div className="flex flex-wrap items-center gap-2">
							<Label htmlFor={`${id}-name`}>{t.fields.name}</Label>
							<ByHand on={baseline.by_hand.name} />
						</div>
						<Textarea
							id={`${id}-name`}
							rows={2}
							maxLength={5000}
							value={field.state.value}
							aria-invalid={badName !== undefined}
							aria-describedby={`${id}-name-note`}
							onBlur={field.handleBlur}
							onChange={(event) => field.handleChange(event.target.value)}
						/>
						<p
							id={`${id}-name-note`}
							role={badName ? "alert" : undefined}
							className={
								badName
									? "text-sm font-medium"
									: "text-sm text-muted-foreground"
							}
						>
							{badName ?? t.nameHint}
						</p>
					</div>
				)}
			</form.Field>
			<form.Field name="description">
				{(field) => (
					<div className="flex flex-col gap-2">
						<YaziBody
							label={t.fields.description}
							hint={t.descriptionHint}
							self={selfOf(item)}
							maxLength={200_000}
							value={field.state.value}
							onBlur={field.handleBlur}
							onChange={(value) => field.handleChange(value)}
						/>
						<div className="flex flex-wrap items-center gap-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={field.state.value === ""}
								onClick={() => field.handleChange("")}
							>
								{t.clearDescription}
							</Button>
							<ByHand on={item.by_hand.description} />
						</div>
					</div>
				)}
			</form.Field>
			{gtip && (
				<>
					<form.Field name="unit">
						{(field) => (
							<div className="flex flex-col gap-2">
								<div className="flex flex-wrap items-center gap-2">
									<Label htmlFor={`${id}-unit`}>{t.fields.unit}</Label>
									<ByHand on={item.by_hand.unit} />
								</div>
								<Select
									value={field.state.value || NOT_FILLED}
									onValueChange={(value) => {
										// Radix reports "" while its items are not there yet.
										if (!value) return;
										field.handleChange(
											value === NOT_FILLED ? "" : (value as Unit),
										);
									}}
								>
									<SelectTrigger id={`${id}-unit`}>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value={NOT_FILLED}>{t.notFilled}</SelectItem>
										{UNITS.map((unit) => (
											<SelectItem key={unit} value={unit}>
												{unit}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						)}
					</form.Field>
					<form.Field name="legal_limit">
						{(field) => (
							<div className="flex flex-col gap-2">
								<div className="flex flex-wrap items-center gap-2">
									<Label htmlFor={`${id}-limit`}>{t.fields.legal_limit}</Label>
									<ByHand on={item.by_hand.legal_limit} />
								</div>
								<Input
									id={`${id}-limit`}
									inputMode="decimal"
									className="max-w-40 font-mono"
									value={field.state.value}
									aria-invalid={badLimit !== undefined}
									aria-describedby={`${id}-limit-note`}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
								<p
									id={`${id}-limit-note`}
									role={badLimit ? "alert" : undefined}
									className={
										badLimit
											? "text-sm font-medium"
											: "text-sm text-muted-foreground"
									}
								>
									{badLimit ?? t.limitHint}
								</p>
							</div>
						)}
					</form.Field>
					<fieldset className="flex flex-col gap-3">
						<legend className="font-semibold">{t.ratesHeading}</legend>
						<p className="text-sm text-muted-foreground">
							{baseline.rates?.length ? t.ratesHint : t.noGroups}
						</p>
						{Boolean(baseline.rates?.length) && (
							// The inputs have their own labels; these head the columns.
							<div
								aria-hidden="true"
								className={`hidden text-sm font-semibold sm:grid ${RATE_COLUMNS}`}
							>
								<span>{t.group}</span>
								{RATE_PARTS.map(([part, label]) => (
									<span key={part}>{label}</span>
								))}
							</div>
						)}
						{baseline.rates?.map((row, index) => (
							<fieldset key={row.group} className="min-w-0 border-t pt-2">
								<legend className="sr-only">
									{row.group_name} ({row.group})
								</legend>
								<div
									className={`grid items-end sm:items-start ${RATE_COLUMNS}`}
								>
									<div className="col-span-3 flex flex-wrap items-center gap-2 text-sm sm:col-span-1 sm:pt-2">
										<span aria-hidden="true" className="font-semibold">
											{row.group_name} ({row.group})
										</span>
										<ByHand on={row.by_hand} />
									</div>
									{RATE_PARTS.map(([part, label]) => (
										<form.Field key={part} name={`rates[${index}].${part}`}>
											{(field) => (
												<div className="flex min-w-0 flex-col gap-1">
													<Label
														htmlFor={`${id}-${row.group}-${part}`}
														className="sm:sr-only"
													>
														{label}
													</Label>
													<Input
														id={`${id}-${row.group}-${part}`}
														inputMode={part === "raw" ? "text" : "decimal"}
														maxLength={part === "raw" ? 2000 : 7}
														className="font-mono"
														value={field.state.value}
														aria-invalid={badRates[index] !== undefined}
														onBlur={field.handleBlur}
														onChange={(event) =>
															field.handleChange(event.target.value)
														}
													/>
												</div>
											)}
										</form.Field>
									))}
								</div>
								{badRates[index] && (
									<p role="alert" className="mt-1 text-sm font-medium">
										{badRates[index]}
									</p>
								)}
							</fieldset>
						))}
					</fieldset>
				</>
			)}
			{askCode && (
				<div className="flex flex-col gap-1">
					<Label htmlFor={`${id}-code`}>{t.code}</Label>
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
					<p id={`${id}-code-note`} className="text-sm text-muted-foreground">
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
					{save.isPending ? t.saving : t.save}
				</Button>
				<output className="text-sm">
					{dirty ? t.notSaved : save.isSuccess ? t.saved : ""}
				</output>
			</div>
		</form>
	);
}
