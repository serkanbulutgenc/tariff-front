import { useForm, useStore } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Link,
	useBlocker,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Sheet } from "#/components/box";
import type { MarkdownEditorHandle } from "#/components/panel/markdown-editor";
import { YaziBody } from "#/components/panel/yazi-body";
import { YaziStatus } from "#/components/panel/yazi-list";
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
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Textarea } from "#/components/ui/textarea";
import { apiClient } from "#/lib/api/client";
import { messages } from "#/lib/messages";
import { formatCode, normalizeCode } from "#/lib/tariff";
import {
	browserYazilar,
	COVER_TYPES,
	content,
	coverProblem,
	formatDate,
	formValues,
	type ListSearch,
	markdownFor,
	NEW_YAZI,
	payload,
	savable,
	sourceUrlProblem,
	titleProblem,
	UPLOAD_TYPES,
	type Upload,
	uploadProblem,
	type Yazi,
	type YaziInput,
	yaziKey,
	yaziListKey,
	yaziQuery,
} from "#/lib/yazi";

/** How long after the last change the Yazı is saved. */
const AUTOSAVE_MS = 1000;

/** `id` is null for a Yazı that is still to be written. */
export function YaziEditor({
	id,
	search,
}: {
	id: number | null;
	search: ListSearch;
}) {
	// Made by the editor that is open; it goes on being that editor.
	const [created, setCreated] = useState<Yazi>();
	const own = created !== undefined && (id === null || id === created.id);
	const known = id ?? created?.id;
	const { data, error } = useQuery({
		...yaziQuery(known ?? 0),
		enabled: known !== undefined,
		initialData: own ? created : undefined,
	});
	const yazi = known === undefined ? NEW_YAZI : data;

	if (yazi) {
		return (
			<Editor
				key={id === null || own ? "new" : id}
				yazi={yazi}
				search={search}
				onCreated={setCreated}
			/>
		);
	}
	if (!error) return null;
	return (
		<>
			<p role="alert">{error.message}</p>
			<BackToList search={search} />
		</>
	);
}

function BackToList({ search }: { search: ListSearch }) {
	return (
		<Link
			to="/yonetim/yazilar"
			search={search}
			className="mt-4 inline-block text-sm underline"
		>
			{messages.yazi.backToList}
		</Link>
	);
}

type Write = { publish: boolean; body: YaziInput };

function Editor({
	yazi,
	search,
	onCreated,
}: {
	yazi: Yazi;
	search: ListSearch;
	onCreated: (yazi: Yazi) => void;
}) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const router = useRouter();
	const [initial] = useState(() => formValues(yazi));
	const form = useForm({ defaultValues: initial });
	const values = useStore(form.store, (state) => state.values);
	// What the server last took, as sent: it may tidy what it keeps.
	const [saved, setSaved] = useState(() => JSON.stringify(content(initial)));
	const current = JSON.stringify(content(values));
	const dirty = current !== saved;
	const valid = savable(values);
	const deleted = useRef(false);
	const editorRef = useRef<MarkdownEditorHandle>(null);
	// The server's, once it has one.
	const serverId = useRef(yazi.id || undefined);
	// One at a time, in the order asked for.
	const newScope = useId();
	const [scope] = useState(() => ({
		id: yazi.id ? `yazi-${yazi.id}` : `yazi-new-${newScope}`,
	}));

	/** Creates the Yazı and puts its id in the address, unless it has been left. */
	async function create(title: string): Promise<number> {
		const made = await browserYazilar().create(title);
		serverId.current = made.id;
		onCreated(made);
		// The list may already be on screen again: refetched, not dropped.
		queryClient.invalidateQueries({ queryKey: yaziListKey });
		if (router.latestLocation.pathname.endsWith("/yazilar/yeni")) {
			navigate({
				to: "/yonetim/yazilar/$id",
				params: { id: String(made.id) },
				search,
				replace: true,
				resetScroll: false,
				ignoreBlocker: true,
			});
		}
		return made.id;
	}

	/** `slug` is the server's when the request was made. */
	function written(next: Yazi, body: YaziInput, slug: string) {
		queryClient.setQueryData(yaziKey(next.id), next);
		queryClient.invalidateQueries({ queryKey: yaziListKey });
		const { slug: _, ...sent } = body;
		setSaved(JSON.stringify(sent));
		// Unless it has been typed in since.
		const typed = form.getFieldValue("slug");
		if (typed === slug || typed === body.slug) {
			form.setFieldValue("slug", next.slug);
		}
	}

	const write = useMutation({
		scope,
		mutationFn: async ({ publish, body }: Write) => {
			let sent = body;
			let id = serverId.current;
			if (id === undefined) {
				// Autosave leaves the slug out; one typed by now goes with it.
				const slug = form.getFieldValue("slug");
				if (slug) sent = { ...body, slug };
				id = await create(body.title);
			}
			const next = publish
				? await browserYazilar().publish(id, sent)
				: await browserYazilar().save(id, sent);
			return { next, sent };
		},
		onMutate: () => ({ slug: yazi.slug }),
		onSuccess: ({ next, sent }, _, context) =>
			written(next, sent, context.slug),
	});
	const unpublish = useMutation({
		scope,
		mutationFn: () => browserYazilar().unpublish(yazi.id),
		onSuccess: (next) => {
			queryClient.setQueryData(yaziKey(next.id), next);
			queryClient.invalidateQueries({ queryKey: yaziListKey });
		},
	});
	const remove = useMutation({
		scope,
		mutationFn: () => browserYazilar().remove(yazi.id),
		onSuccess: async () => {
			deleted.current = true;
			queryClient.removeQueries({ queryKey: yaziListKey });
			await navigate({ to: "/yonetim/yazilar", search });
		},
	});
	const { mutate } = write;

	// Autosave. A failed save is not repeated until something changes.
	useEffect(() => {
		if (current === saved || !valid) return;
		const timer = setTimeout(() => {
			mutate({ publish: false, body: JSON.parse(current) });
		}, AUTOSAVE_MS);
		return () => clearTimeout(timer);
	}, [current, saved, valid, mutate]);

	// What the timer has not sent yet goes when the page is left.
	const unsent = useRef<YaziInput | null>(null);
	unsent.current = dirty && valid ? content(values) : null;
	useEffect(
		() => () => {
			if (unsent.current && !deleted.current) {
				mutate({ publish: false, body: unsent.current });
			}
		},
		[mutate],
	);

	// Only what cannot be saved is worth a question; the rest is being saved.
	const stuck = dirty && (!valid || write.isError);
	useBlocker({
		shouldBlockFn: () =>
			stuck && !deleted.current && !window.confirm(messages.yazi.leave),
		enableBeforeUnload: () => dirty,
	});

	function send(publish: boolean) {
		mutate({ publish, body: payload(values, yazi.slug) });
	}

	/** Puts the upload in the text where the caret was, as a paragraph. */
	function addToBody(file: Upload, filename: string) {
		const markdown = markdownFor(file, filename);
		editorRef.current?.insert(
			form.getFieldValue("body") === "" ? markdown : `\n\n${markdown}\n\n`,
		);
	}

	const locked = yazi.published_at !== null;
	const isNew = yazi.id === 0;
	// Nothing is wrong with a new Yazı that nothing has been typed in.
	const untouched = isNew && !dirty;
	const failed = write.error ?? unpublish.error ?? remove.error;

	return (
		<div>
			<BackToList search={search} />
			<h1 className="mt-2 text-2xl font-extrabold">
				{isNew ? messages.yazi.newLabel : messages.yazi.editHeading}
			</h1>
			<div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
				<YaziStatus
					yazi={{
						published: yazi.published,
						has_changes: yazi.published && (yazi.has_changes || dirty),
					}}
				/>
				<output>
					{write.isPending
						? messages.yazi.saving
						: untouched
							? null
							: dirty
								? messages.yazi.notSaved
								: messages.yazi.saved}
				</output>
			</div>
			<dl className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
				<div>
					<dt className="inline">{messages.yazi.publishedAt}: </dt>
					<dd className="inline">{formatDate(yazi.published_at)}</dd>
				</div>
				<div>
					<dt className="inline">{messages.yazi.updatedAt}: </dt>
					<dd className="inline">{formatDate(yazi.updated_at)}</dd>
				</div>
			</dl>

			<Sheet
				id="yazi-content"
				label={messages.yazi.contentLabel}
				className="mt-4"
			>
				<form
					method="post"
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						send(false);
					}}
					className="flex flex-col gap-4"
				>
					<form.Field name="title">
						{(field) => (
							<Field
								label={messages.yazi.fields.title}
								problem={
									untouched ? undefined : titleProblem(field.state.value)
								}
							>
								{(props) => (
									<Input
										{...props}
										maxLength={200}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(event) => field.handleChange(event.target.value)}
									/>
								)}
							</Field>
						)}
					</form.Field>
					<form.Field name="slug">
						{(field) => (
							<Field
								label={messages.yazi.fields.slug}
								hint={
									locked ? messages.yazi.slugLocked : messages.yazi.slugHint
								}
							>
								{(props) => (
									<Input
										{...props}
										maxLength={200}
										readOnly={locked}
										value={field.state.value}
										onChange={(event) => field.handleChange(event.target.value)}
										onBlur={() => {
											field.handleBlur();
											if (field.state.value !== yazi.slug && valid) send(false);
										}}
									/>
								)}
							</Field>
						)}
					</form.Field>
					<form.Field name="summary">
						{(field) => (
							<Field label={messages.yazi.fields.summary}>
								{(props) => (
									<Textarea
										{...props}
										maxLength={500}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(event) => field.handleChange(event.target.value)}
									/>
								)}
							</Field>
						)}
					</form.Field>
					<form.Field name="body">
						{(field) => (
							<YaziBody
								editorRef={editorRef}
								label={messages.yazi.fields.body}
								hint={messages.yazi.bodyHint}
								maxLength={200_000}
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(body) => field.handleChange(body)}
							/>
						)}
					</form.Field>
					<FilePicker
						label={messages.yazi.upload.file}
						hint={messages.yazi.upload.fileHint}
						accept={UPLOAD_TYPES}
						onUploaded={addToBody}
					/>
					<form.Field name="cover_image">
						{(field) => (
							<CoverImage
								path={field.state.value}
								onChange={(path) => field.handleChange(path)}
							/>
						)}
					</form.Field>
					<form.Field name="source_url">
						{(field) => (
							<Field
								label={messages.yazi.fields.sourceUrl}
								problem={sourceUrlProblem(field.state.value)}
							>
								{(props) => (
									<Input
										{...props}
										type="url"
										maxLength={1000}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(event) => field.handleChange(event.target.value)}
									/>
								)}
							</Field>
						)}
					</form.Field>
					<form.Field name="codes">
						{(field) => (
							<LinkedCodes
								linked={yazi.codes}
								codes={field.state.value}
								onChange={(codes) => field.handleChange(codes)}
							/>
						)}
					</form.Field>
				</form>
			</Sheet>

			{failed && (
				<p role="alert" className="mt-4 text-sm font-medium">
					{failed.message}
				</p>
			)}
			<div className="mt-6 flex flex-wrap gap-2">
				<Button
					type="button"
					disabled={
						// Not while saving: the writes queue, and a click that
						// blurs the slug would be lost.
						!valid || (yazi.published && !yazi.has_changes && !dirty)
					}
					onClick={() => send(true)}
				>
					{yazi.published ? messages.yazi.update : messages.yazi.publish}
				</Button>
				{dirty && write.isError && (
					<Button
						type="button"
						variant="outline"
						disabled={!valid}
						onClick={() => send(false)}
					>
						{messages.error.retry}
					</Button>
				)}
				{yazi.published && (
					<Button
						type="button"
						variant="outline"
						disabled={unpublish.isPending}
						onClick={() => unpublish.mutate()}
					>
						{messages.yazi.unpublish}
					</Button>
				)}
				{!isNew && (
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button type="button" variant="destructive">
								{messages.yazi.delete}
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogTitle>{messages.yazi.deleteTitle}</AlertDialogTitle>
							<AlertDialogDescription>
								{messages.yazi.deleteWarning}
							</AlertDialogDescription>
							<AlertDialogFooter>
								<AlertDialogCancel>{messages.yazi.cancel}</AlertDialogCancel>
								<AlertDialogAction onClick={() => remove.mutate()}>
									{messages.yazi.confirmDelete}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				)}
			</div>
		</div>
	);
}

/** A label, its control, and what to say under it. */
function Field({
	label,
	hint,
	problem,
	children,
}: {
	label: string;
	hint?: string;
	problem?: string;
	children: (props: {
		id: string;
		"aria-invalid": boolean;
		"aria-describedby": string | undefined;
	}) => ReactNode;
}) {
	const id = useId();
	const note = problem ?? hint;

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id}>{label}</Label>
			{children({
				id,
				"aria-invalid": problem !== undefined,
				"aria-describedby": note ? `${id}-note` : undefined,
			})}
			{note && (
				<p id={`${id}-note`} className="text-sm text-muted-foreground">
					{note}
				</p>
			)}
		</div>
	);
}

/** Uploads a file the moment it is chosen. The file's address goes to `onUploaded`. */
function FilePicker({
	label,
	hint,
	accept,
	onUploaded,
}: {
	label: string;
	hint: string;
	accept: string;
	onUploaded: (file: Upload, filename: string) => void;
}) {
	const [refused, setRefused] = useState<string>();
	const upload = useMutation({
		mutationFn: (file: File) => browserYazilar().upload(file),
		onSuccess: (done, file) => onUploaded(done, file.name),
	});

	return (
		<Field label={label} hint={hint}>
			{(props) => (
				<>
					<Input
						{...props}
						type="file"
						accept={accept}
						disabled={upload.isPending}
						onChange={(event) => {
							const input = event.currentTarget;
							const file = input.files?.[0];
							input.value = "";
							upload.reset();
							const problem = file && uploadProblem(file);
							setRefused(problem);
							if (file && !problem) upload.mutate(file);
						}}
					/>
					{upload.isPending && (
						<output className="text-sm">
							{messages.yazi.upload.uploading}
						</output>
					)}
					{(refused ?? upload.error?.message) && (
						<p role="alert" className="text-sm font-medium">
							{refused ?? upload.error?.message}
						</p>
					)}
				</>
			)}
		</Field>
	);
}

/** The cover: uploaded here, shown as it will be, removable. */
function CoverImage({
	path,
	onChange,
}: {
	path: string;
	onChange: (path: string) => void;
}) {
	return (
		<div className="flex flex-col gap-2">
			{path ? (
				<div className="flex items-start gap-3">
					<img
						src={path}
						alt=""
						className="h-24 w-40 rounded-md border object-cover"
					/>
					<div className="flex min-w-0 flex-col items-start gap-1">
						<code className="max-w-full break-all text-xs">{path}</code>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={() => onChange("")}
						>
							{messages.yazi.upload.coverRemove}
						</Button>
					</div>
				</div>
			) : (
				<p className="text-sm text-muted-foreground">
					{messages.yazi.upload.coverNone}
				</p>
			)}
			{coverProblem(path) && (
				<p role="alert" className="text-sm font-medium">
					{coverProblem(path)}
				</p>
			)}
			<FilePicker
				label={messages.yazi.upload.coverChoose}
				hint={messages.yazi.upload.coverHint}
				accept={COVER_TYPES}
				onUploaded={(file) => onChange(file.url)}
			/>
		</div>
	);
}

/** The Kods a Yazı is linked to. Only one that exists can be added. */
function LinkedCodes({
	linked,
	codes,
	onChange,
}: {
	linked: Yazi["codes"];
	codes: string[];
	onChange: (codes: string[]) => void;
}) {
	const id = useId();
	const [typed, setTyped] = useState("");
	// Names of the Kods added since the last save.
	const [added, setAdded] = useState<Record<string, string>>({});
	const latest = useRef(codes);
	latest.current = codes;
	const find = useMutation({
		mutationFn: async (code: string) => {
			const { data, response } = await apiClient().GET(
				"/api/v1/nodes/{code}/",
				{ params: { path: { code } }, signal: AbortSignal.timeout(10_000) },
			);
			if (data) return data;
			throw new Error(
				response.status === 404
					? messages.yazi.unknownCode
					: messages.yazi.failed,
			);
		},
		onSuccess: (node) => {
			setAdded((names) => ({ ...names, [node.code]: node.name }));
			setTyped("");
			if (!latest.current.includes(node.code)) {
				onChange([...latest.current, node.code]);
			}
		},
	});

	function add() {
		const code = normalizeCode(typed);
		if (code) find.mutate(code);
	}

	const nameOf = (code: string) =>
		added[code] ?? linked.find((kod) => kod.code === code)?.name;

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={id}>{messages.yazi.fields.codes}</Label>
			{codes.length > 0 && (
				<ul
					className="flex flex-col gap-1"
					aria-label={messages.yazi.fields.codes}
				>
					{codes.map((code) => (
						<li key={code} className="flex items-center gap-2 text-sm">
							<span className="font-mono">{formatCode(code)}</span>
							<span className="min-w-0 flex-1">
								{nameOf(code) ?? messages.yazi.vanishedCode}
							</span>
							<Button
								type="button"
								variant="ghost"
								size="icon-sm"
								aria-label={`${formatCode(code)} ${messages.yazi.removeCode}`}
								onClick={() => onChange(codes.filter((c) => c !== code))}
							>
								<X aria-hidden="true" />
							</Button>
						</li>
					))}
				</ul>
			)}
			<div className="flex gap-2">
				<Input
					id={id}
					inputMode="numeric"
					value={typed}
					onChange={(event) => {
						setTyped(event.target.value);
						find.reset();
					}}
					onKeyDown={(event) => {
						if (event.key !== "Enter") return;
						event.preventDefault();
						add();
					}}
				/>
				<Button
					type="button"
					variant="outline"
					disabled={!normalizeCode(typed) || find.isPending}
					onClick={add}
				>
					{messages.yazi.addCode}
				</Button>
			</div>
			{find.error && (
				<p role="alert" className="text-sm font-medium">
					{find.error.message}
				</p>
			)}
		</div>
	);
}
