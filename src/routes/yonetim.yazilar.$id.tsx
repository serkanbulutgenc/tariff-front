import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	useAdminYazi,
	useYaziActions,
	type YaziIn,
} from "#/lib/api/admin-queries";
import type { components } from "#/lib/api/schema.gen";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/yonetim/yazilar/$id")({
	component: EditPost,
});

const t = messages.admin.posts;

function EditPost() {
	const { id } = Route.useParams();
	const { data, isError, isPending } = useAdminYazi(Number(id));
	if (isPending) return <p>{messages.loading}</p>;
	if (isError || !data) return <p role="alert">{t.notFound}</p>;
	// Keyed by the save time, so that the form's defaults follow the saved post.
	return <Editor key={data.saved_at} yazi={data} />;
}

function Editor({ yazi }: { yazi: components["schemas"]["YaziOut"] }) {
	const id = useId();
	const navigate = useNavigate();
	const { save, publish, unpublish, remove } = useYaziActions();
	const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
		null,
	);

	function read(form: HTMLFormElement): YaziIn | null {
		const f = new FormData(form);
		const title = String(f.get("title") ?? "").trim();
		if (!title) {
			setMessage({ ok: false, text: t.required });
			return null;
		}
		return {
			title,
			slug: String(f.get("slug") ?? "").trim() || null,
			summary: String(f.get("summary") ?? ""),
			body: String(f.get("body") ?? ""),
			codes: String(f.get("codes") ?? "")
				.split(/[,\s]+/)
				.map((code) => code.replace(/\D/g, ""))
				.filter(Boolean),
			cover_image: String(f.get("cover_image") ?? "").trim(),
			source_url: String(f.get("source_url") ?? "").trim(),
		};
	}

	const fail = (error: unknown) =>
		setMessage({
			ok: false,
			text: String(error).includes("409") ? t.conflict : t.failed,
		});

	function run(form: HTMLFormElement | null, action: "save" | "publish") {
		if (!form) return;
		const body = read(form);
		if (!body) return;
		setMessage(null);
		(action === "save" ? save : publish).mutate(
			{ id: yazi.id, body },
			{
				onSuccess: () => setMessage({ ok: true, text: t.saved }),
				onError: fail,
			},
		);
	}

	return (
		<>
			<Sheet
				id={`${id}-h`}
				label={t.editHeading}
				aside={
					<span className="text-xs normal-case">
						{yazi.published ? t.published : t.draft}
						{yazi.published && yazi.has_changes && ` · ${t.changed}`}
					</span>
				}
			>
				<form
					className="grid max-w-2xl gap-4"
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						run(event.currentTarget, "save");
					}}
				>
					<Field label={t.title} htmlFor={`${id}-title`}>
						<Input id={`${id}-title`} name="title" defaultValue={yazi.title} />
					</Field>
					<Field label={t.slug} htmlFor={`${id}-slug`}>
						<Input
							id={`${id}-slug`}
							name="slug"
							defaultValue={yazi.slug}
							className="font-mono"
						/>
					</Field>
					<Field label={t.summary} htmlFor={`${id}-summary`}>
						<Input
							id={`${id}-summary`}
							name="summary"
							defaultValue={yazi.summary}
						/>
					</Field>
					<div>
						<label
							htmlFor={`${id}-body`}
							className="mb-1 block text-sm font-semibold"
						>
							{t.body}
						</label>
						<textarea
							id={`${id}-body`}
							name="body"
							rows={12}
							defaultValue={yazi.body}
							className="w-full rounded-md border border-input bg-card px-3 py-2 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
						/>
					</div>
					<Field label={t.codes} htmlFor={`${id}-codes`}>
						<Input
							id={`${id}-codes`}
							name="codes"
							defaultValue={yazi.codes.map((c) => c.code).join(", ")}
							placeholder={t.codesHint}
							className="font-mono"
						/>
					</Field>
					<Field label={t.coverImage} htmlFor={`${id}-cover`}>
						<Input
							id={`${id}-cover`}
							name="cover_image"
							defaultValue={yazi.cover_image}
							className="font-mono"
						/>
					</Field>
					<Field label={t.sourceUrl} htmlFor={`${id}-source`}>
						<Input
							id={`${id}-source`}
							name="source_url"
							defaultValue={yazi.source_url}
							className="font-mono"
						/>
					</Field>
					{message && (
						<p
							role={message.ok ? "status" : "alert"}
							className={
								message.ok ? "font-semibold" : "font-semibold text-destructive"
							}
						>
							{message.text}
						</p>
					)}
					<div className="flex flex-wrap gap-3">
						<Button type="submit" variant="outline" disabled={save.isPending}>
							{t.save}
						</Button>
						<Button
							type="button"
							disabled={publish.isPending}
							onClick={(event) => run(event.currentTarget.form, "publish")}
						>
							{t.publish}
						</Button>
						{yazi.published && (
							<Button
								type="button"
								variant="outline"
								disabled={unpublish.isPending}
								onClick={() =>
									unpublish.mutate(yazi.id, {
										onSuccess: () => setMessage({ ok: true, text: t.saved }),
										onError: fail,
									})
								}
							>
								{t.unpublish}
							</Button>
						)}
						<Link
							to="/yonetim/yazilar"
							className="inline-flex h-10 items-center rounded-md border border-input bg-card px-4 text-sm font-semibold hover:bg-accent"
						>
							{t.cancel}
						</Link>
					</div>
				</form>
			</Sheet>
			<Sheet
				id={`${id}-danger`}
				label={t.dangerZone}
				copy="pink"
				className="mt-12"
			>
				<p className="text-sm">{t.dangerBody}</p>
				<Button
					className="mt-4"
					variant="destructive"
					disabled={remove.isPending}
					onClick={() =>
						remove.mutate(yazi.id, {
							onSuccess: () => navigate({ to: "/yonetim/yazilar" }),
							onError: fail,
						})
					}
				>
					{t.delete}
				</Button>
			</Sheet>
		</>
	);
}
