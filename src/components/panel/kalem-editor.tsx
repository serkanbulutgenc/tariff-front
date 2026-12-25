import { useForm, useStore } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useBlocker } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Sheet } from "#/components/box";
import { Markdown } from "#/components/markdown/markdown";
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
import {
	browserKalemler,
	changes,
	formValues,
	type Item,
	type ItemInput,
	type ItemValues,
	itemKey,
	itemListKey,
	itemName,
	itemQuery,
	type ListSearch,
	limitProblem,
	UNITS,
	type Unit,
} from "#/lib/kalemler";
import { messages } from "#/lib/messages";
import { fullDefinition } from "#/lib/tariff";
import { withTitle } from "#/lib/titles";
import { formatDate } from "#/lib/yazi";

const t = messages.kalemler;
/** The choice list cannot hold empty text. "Birim yok" is a unit of its own. */
const NOT_FILLED = "not-filled";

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
		<div className="max-w-3xl">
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
			<p className="mt-2 text-sm">
				{item.edited_at
					? `${t.lastEdit}: ${item.edited_by ?? t.goneAccount}, ${formatDate(item.edited_at)}`
					: t.neverEdited}
			</p>
			<Sheet id="kalem-fields" label={t.fieldsHeading} className="mt-4">
				{item.editable ? (
					<EditForm year={year} kalem={kalem} item={item} />
				) : (
					<ReadOnly item={item} />
				)}
			</Sheet>
		</>
	);
}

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

	return (
		<>
			<p className="text-sm font-medium">{t.readOnly}</p>
			<h3 className="mt-4 flex flex-wrap items-center gap-2 font-semibold">
				{t.fields.description}
				<ByHand on={item.by_hand.description} />
			</h3>
			{item.description ? (
				<Markdown source={item.description} />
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
		</>
	);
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
	const badLimit = gtip ? limitProblem(values.legal_limit) : undefined;
	const body = changes(values, baseline);
	const dirty = Object.keys(body).length > 0;

	const save = useMutation({
		mutationFn: ({ body }: Write) =>
			browserKalemler().update(year, kalem, body),
		onSuccess: (next, { typed }) => {
			queryClient.setQueryData(itemKey(year, kalem), next);
			queryClient.removeQueries({ queryKey: itemListKey });
			// Unless it has been typed in since, a field shows what was kept.
			const kept = formValues(next);
			for (const name of ["description", "unit", "legal_limit"] as const) {
				if (form.getFieldValue(name) === typed[name]) {
					form.setFieldValue(name, kept[name]);
				}
			}
			setBaseline(next);
		},
	});

	useBlocker({
		shouldBlockFn: () =>
			(dirty || badLimit !== undefined) && !window.confirm(t.leave),
		enableBeforeUnload: () => dirty || badLimit !== undefined,
	});

	return (
		<form
			method="post"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				if (dirty && !badLimit && !save.isPending) {
					save.mutate({ body, typed: values });
				}
			}}
			className="flex flex-col gap-4"
		>
			<form.Field name="description">
				{(field) => (
					<div className="flex flex-col gap-2">
						<YaziBody
							label={t.fields.description}
							hint={t.descriptionHint}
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
				</>
			)}
			{save.error && (
				<p role="alert" className="text-sm font-medium">
					{save.error.message}
				</p>
			)}
			<p className="text-sm">{t.saveHint}</p>
			<div className="flex flex-wrap items-center gap-3">
				<Button
					type="submit"
					disabled={!dirty || badLimit !== undefined || save.isPending}
				>
					{save.isPending ? t.saving : t.save}
				</Button>
				<output className="text-sm">
					{dirty ? t.notSaved : save.isSuccess ? t.saved : ""}
				</output>
			</div>
		</form>
	);
}
