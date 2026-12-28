import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { CurrentJob, Problem } from "#/components/panel/tarife-job";
import { date, FILES, Section } from "#/components/panel/tarife-shared";
import { ApplyDialog } from "#/components/panel/uyelik-dialog";
import { PublishDialog } from "#/components/panel/yayin-dialog";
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
import { messages } from "#/lib/messages";
import {
	browserTarife,
	type FileKind,
	formatSize,
	isActive,
	jobFor,
	membersUpload,
	midYearUpload,
	type Overview,
	type RunKind,
	tarifeKey,
	type Upload,
	uploadFor,
	uploadsFor,
	wasTried,
	writableEditions,
	YEAR_STEPS,
	type YearStep,
} from "#/lib/tarife";

const t = messages.tarife;
const MIN_YEAR = 2000;
const MAX_YEAR = 2200;

export const validYear = (year: number) =>
	Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;

/**
 * When the step changes under a button that had the focus, the focus goes to the
 * new step instead of the top of the page.
 */
function Step({ step, children }: { step: string; children: ReactNode }) {
	const ref = useRef<HTMLDivElement>(null);
	const shown = useRef(step);
	useEffect(() => {
		if (shown.current === step) return;
		shown.current = step;
		if (document.activeElement === document.body) ref.current?.focus();
	}, [step]);
	return (
		<div ref={ref} tabIndex={-1} className="outline-none">
			{children}
		</div>
	);
}

/** Choosing files and keeping them; it says when they are kept. */
function UploadForm({
	kinds,
	limits,
	onUploaded,
}: {
	kinds: FileKind[];
	limits: Overview["limits"];
	onUploaded: () => void;
}) {
	const id = useId();
	const queryClient = useQueryClient();
	// A new key empties the file inputs, which React cannot set.
	const [round, setRound] = useState(0);
	const send = useMutation({
		mutationFn: (files: Partial<Record<FileKind, File>>) =>
			browserTarife().upload(files),
		onSuccess: async () => {
			setRound((n) => n + 1);
			await queryClient.invalidateQueries({ queryKey: tarifeKey });
			onUploaded();
		},
		onError: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});
	const [refused, setRefused] = useState<string | null>(null);
	const form = useForm({
		defaultValues: {} as Partial<Record<FileKind, File>>,
		onSubmit: ({ value }) => {
			const chosen = Object.values(value).some(Boolean);
			// A rates job reads both, so one of them alone could never be tried.
			const halfPair = Boolean(value.rates) !== Boolean(value.groups);
			// Among a year's files, only the rates import reads members.csv.
			const unread =
				kinds.includes("rates") &&
				value.members &&
				!(value.rates && value.groups);
			const why = !chosen
				? t.pickFile
				: halfPair
					? t.ratesPair
					: unread
						? t.membersNeedRates
						: null;
			setRefused(why);
			if (!why) send.mutate(value);
		},
	});

	return (
		<>
			<p className="mt-2 text-sm">
				{t.uploadHint}{" "}
				{kinds.map((kind) => `${kind}: ${formatSize(limits[kind])}`).join(", ")}
			</p>
			{kinds.includes("rates") && (
				<p className="mt-2 text-sm">{t.membersOptional}</p>
			)}
			<form
				key={round}
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					form.handleSubmit();
				}}
				className="mt-4 flex flex-col gap-3"
			>
				{kinds.map((kind) => (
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
				{refused && !send.isPending && (
					<p role="alert" className="text-sm font-medium">
						{refused}
					</p>
				)}
				<Problem error={send.error} />
			</form>
		</>
	);
}

/**
 * One file's way in: try it, read what the try found, then import it. Only the
 * next of the two is offered.
 */
function FileRun({
	data,
	upload,
	kind,
	year,
	current = false,
	onStart,
	onOtherFile,
}: {
	data: Overview;
	upload: Upload;
	kind: RunKind;
	year: number;
	/** The import writes into the Geçerli Sürüm. */
	current?: boolean;
	onStart: () => void;
	onOtherFile: () => void;
}) {
	const queryClient = useQueryClient();
	const busy = data.jobs.some(isActive);
	const start = useMutation({
		mutationFn: ({ dryRun, code }: { dryRun: boolean; code?: string }) =>
			browserTarife().start({ upload: upload.id, kind, year, dryRun, code }),
		onSettled: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});
	const tried = wasTried(data.jobs, upload.id, kind, year);
	const job = jobFor(data.jobs, upload.id, kind, year);
	// Nothing left to do with this file, unless the tree was imported over it.
	const imported =
		job !== undefined &&
		!job.dry_run &&
		job.state === "succeeded" &&
		!data.jobs.some(
			(other) =>
				other.id > job.id &&
				other.kind === "tree" &&
				other.year === year &&
				!other.dry_run &&
				other.state === "succeeded",
		);

	return (
		<>
			<p className="mt-2 text-sm">
				{t.usingUpload}: {t.uploadNo} #{upload.id} ({date(upload.created_at)})
			</p>
			{kind === "rates" && (
				<p className="mt-2 text-sm">
					{upload.members_size == null ? t.withoutMembers : t.withMembers}
				</p>
			)}
			{job && <CurrentJob job={job} />}
			<div className="mt-4 flex flex-wrap gap-2">
				{!imported && kind === "members" && current && tried ? (
					<ApplyDialog
						year={year}
						disabled={busy}
						onApply={async (code) => {
							onStart();
							await start.mutateAsync({ dryRun: false, code });
						}}
					/>
				) : !imported ? (
					<Button
						type="button"
						disabled={busy || start.isPending}
						onClick={() => {
							onStart();
							start.mutate({ dryRun: !tried });
						}}
					>
						{!tried ? t.dryRun : current ? t.importCurrent : t.importDraft}
					</Button>
				) : null}
				<Button type="button" variant="outline" onClick={onOtherFile}>
					{t.otherFile}
				</Button>
			</div>
			{!(kind === "members" && current && tried) && (
				<Problem error={start.error} />
			)}
		</>
	);
}

/** Preparing a year, one step at a time: files, tree, rates, publishing. */
export function NewYear({
	data,
	year,
	typedYear,
	onYear,
	step,
	derived,
	onStep,
}: {
	data: Overview;
	year: number;
	typedYear: string;
	onYear: (value: string) => void;
	/** The step shown: the one the server is at, unless another was chosen. */
	step: YearStep;
	derived: YearStep;
	onStep: (step: YearStep | null) => void;
}) {
	const id = useId();
	const [uploaded, setUploaded] = useState(false);
	const edition = data.editions.find((e) => e.year === year);
	const draft = edition && !edition.published;
	const usable = uploadsFor(data.uploads, data.jobs, year);
	const tree = uploadFor(usable, "tree");
	const rates = uploadFor(usable, "rates");
	const items = uploadFor(usable, "items");
	const open: Record<YearStep, boolean> = {
		upload: true,
		tree: Boolean(tree),
		rates: Boolean(draft && rates),
		publish: Boolean(draft),
	};
	const shown = open[step] ? step : derived;
	const no = YEAR_STEPS.indexOf(shown) + 1;
	// The newest job of the year, when it put something into the draft.
	const last = data.jobs.find((job) => job.year === year);
	const done =
		last && !last.dry_run && last.state === "succeeded" ? last : undefined;

	const go = (next: YearStep) => {
		setUploaded(false);
		// Choosing the server's own step follows it again as it moves on.
		onStep(next === derived ? null : next);
	};
	const otherFile = () => go("upload");

	return (
		<>
			<div className="mt-4 flex max-w-40 flex-col gap-1">
				<Label htmlFor={`${id}-year`}>{t.year}</Label>
				<Input
					id={`${id}-year`}
					name="year"
					type="number"
					inputMode="numeric"
					min={MIN_YEAR}
					max={MAX_YEAR}
					value={typedYear}
					onChange={(event) => {
						setUploaded(false);
						onYear(event.target.value);
					}}
				/>
			</div>
			{!validYear(year) ? (
				<p role="alert" className="mt-4 text-sm font-medium">
					{t.badYear}
				</p>
			) : edition?.published ? (
				<p className="mt-4 text-sm">{t.publishedYear}</p>
			) : (
				<>
					<nav aria-label={t.stepsLabel} className="mt-4">
						<ol className="flex flex-wrap gap-2">
							{YEAR_STEPS.map((name, index) => (
								<li key={name}>
									<Button
										type="button"
										size="sm"
										variant={name === shown ? "default" : "outline"}
										aria-current={name === shown ? "step" : undefined}
										disabled={!open[name]}
										onClick={() => go(name)}
									>
										{index + 1}. {t.steps[name]}
									</Button>
								</li>
							))}
						</ol>
					</nav>
					<p className="sr-only" aria-live="polite">
						{`${t.stepWord} ${no}/${YEAR_STEPS.length}: ${t.steps[shown]}`}
					</p>
					{uploaded && (
						<output className="mt-4 block text-sm">{t.uploaded}</output>
					)}
					{done && (
						<output className="mt-4 block text-sm">
							{`${t.importedNote}: ${t.kinds[done.kind]} ${done.year}`}
						</output>
					)}
					<Step step={shown}>
						<Section
							title={shown === "upload" ? t.uploadHeading : t.steps[shown]}
							copy={shown === "publish" ? "pink" : "green"}
						>
							{shown === "upload" && (
								<UploadForm
									kinds={FILES}
									limits={data.limits}
									onUploaded={() => {
										setUploaded(true);
										onStep(null);
									}}
								/>
							)}
							{(shown === "tree" || shown === "rates") && (
								<>
									<p className="mt-2 text-sm">{t.tryHint}</p>
									<FileRun
										key={`${shown}-${year}`}
										data={data}
										// The step is open only when its upload is there.
										upload={(shown === "tree" ? tree : rates) as Upload}
										kind={shown}
										year={year}
										onStart={() => setUploaded(false)}
										onOtherFile={otherFile}
									/>
								</>
							)}
							{shown === "publish" && (
								<>
									<p className="mt-2 text-sm">{t.publishHint}</p>
									<div className="mt-4">
										<PublishDialog
											year={year}
											rollback={false}
											disabled={data.jobs.some(isActive)}
										/>
									</div>
									{items && (
										<div className="mt-6 border-t pt-4">
											<h3 className="font-semibold">{t.optionalItems}</h3>
											<FileRun
												key={`items-${year}`}
												data={data}
												upload={items}
												kind="items"
												year={year}
												onStart={() => setUploaded(false)}
												onOtherFile={otherFile}
											/>
										</div>
									)}
								</>
							)}
						</Section>
					</Step>
				</>
			)}
		</>
	);
}

/** An item-fields file into the Geçerli Sürüm during its year. */
export function MidYear({ data }: { data: Overview }) {
	const [again, setAgain] = useState(false);
	const [uploaded, setUploaded] = useState(false);
	const year = data.editions.find((e) => e.is_current)?.year;
	const upload =
		year === undefined
			? undefined
			: midYearUpload(uploadsFor(data.uploads, data.jobs, year));
	if (year === undefined) return <p className="mt-4">{t.noCurrent}</p>;
	const sending = again || !upload;

	return (
		<Step step={sending ? "upload" : "items"}>
			{uploaded && <output className="mt-4 block text-sm">{t.uploaded}</output>}
			<Section title={`${t.kinds.items}: ${year}`} copy="green">
				<p className="mt-2 text-sm">{t.midYearHint}</p>
				<p className="mt-2 text-sm">{t.itemsHint}</p>
				{sending ? (
					<UploadForm
						kinds={["items"]}
						limits={data.limits}
						onUploaded={() => {
							setUploaded(true);
							setAgain(false);
						}}
					/>
				) : (
					<FileRun
						data={data}
						upload={upload}
						kind="items"
						year={year}
						current
						onStart={() => setUploaded(false)}
						onOtherFile={() => {
							setUploaded(false);
							setAgain(true);
						}}
					/>
				)}
			</Section>
		</Step>
	);
}

/**
 * The Ülke membership alone, into a Taslak or the Geçerli Sürüm: rates and
 * Menşe Grubu stay as they are.
 */
export function Memberships({ data }: { data: Overview }) {
	const id = useId();
	const [chosen, setChosen] = useState<number | null>(null);
	const [again, setAgain] = useState(false);
	const [uploaded, setUploaded] = useState(false);
	const editions = writableEditions(data.editions);
	const edition =
		editions.find((e) => e.year === chosen) ??
		editions.find((e) => e.is_current) ??
		editions[0];
	if (!edition) return <p className="mt-4">{t.noWritable}</p>;
	const { year } = edition;
	const upload = membersUpload(uploadsFor(data.uploads, data.jobs, year));
	const sending = again || !upload;

	return (
		<>
			<div className="mt-4 flex max-w-52 flex-col gap-1">
				<Label htmlFor={`${id}-edition`}>{t.membersEdition}</Label>
				<Select
					value={String(year)}
					onValueChange={(value) => {
						setUploaded(false);
						setChosen(Number(value));
					}}
				>
					<SelectTrigger id={`${id}-edition`}>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{editions.map((e) => (
							<SelectItem key={e.year} value={String(e.year)}>
								{e.year}: {e.is_current ? t.current : t.draft}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<Step step={sending ? "upload" : "members"}>
				{uploaded && (
					<output className="mt-4 block text-sm">{t.uploaded}</output>
				)}
				<Section title={`${t.kinds.members}: ${year}`} copy="green">
					<p className="mt-2 text-sm">{t.membersHint}</p>
					{sending ? (
						<UploadForm
							kinds={["members"]}
							limits={data.limits}
							onUploaded={() => {
								setUploaded(true);
								setAgain(false);
							}}
						/>
					) : (
						<FileRun
							key={`${year}-${upload.id}`}
							data={data}
							upload={upload}
							kind="members"
							year={year}
							current={edition.is_current}
							onStart={() => setUploaded(false)}
							onOtherFile={() => {
								setUploaded(false);
								setAgain(true);
							}}
						/>
					)}
				</Section>
			</Step>
		</>
	);
}
