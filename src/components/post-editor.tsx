import { Link, useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { labelClass, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";
import { actions } from "#/lib/mock/store";
import type { Post } from "#/lib/mock/types";

const slugify = (text: string) =>
	text
		.toLocaleLowerCase("tr")
		.replace(/ç/g, "c")
		.replace(/ğ/g, "g")
		.replace(/ı/g, "i")
		.replace(/ö/g, "o")
		.replace(/ş/g, "s")
		.replace(/ü/g, "u")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");

/** Create or edit a post. Deleting sits alone below the form. */
export function PostEditor({ post }: { post?: Post }) {
	const id = useId();
	const navigate = useNavigate();
	const [error, setError] = useState(false);
	const t = messages.admin.posts;

	return (
		<>
			<Sheet id={`${id}-h`} label={post ? t.editHeading : t.newHeading}>
				<form
					className="grid max-w-2xl gap-4"
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						const form = new FormData(event.currentTarget);
						const title = String(form.get("title")).trim();
						const body = String(form.get("body")).trim();
						if (!title || !body) {
							setError(true);
							return;
						}
						actions.savePost({
							id: post?.id,
							title,
							slug: slugify(String(form.get("slug")) || title) || "yazi",
							summary: String(form.get("summary")).trim(),
							paragraphs: body
								.split(/\n\s*\n/)
								.map((p) => p.trim())
								.filter(Boolean),
							codes: String(form.get("codes"))
								.split(/[,\s]+/)
								.map((c) => c.replace(/\D/g, ""))
								.filter(Boolean),
							status:
								form.get("status") === "published" ? "published" : "draft",
							author: post?.author ?? "Yönetici",
							publishedAt:
								post?.publishedAt ?? new Date().toISOString().slice(0, 10),
						});
						navigate({ to: "/yonetim/yazilar" });
					}}
				>
					<div>
						<label htmlFor={`${id}-title`} className={labelClass}>
							{t.title}
						</label>
						<Input
							id={`${id}-title`}
							name="title"
							defaultValue={post?.title}
							aria-invalid={error}
						/>
					</div>
					<div>
						<label htmlFor={`${id}-slug`} className={labelClass}>
							{t.slug}
						</label>
						<Input
							id={`${id}-slug`}
							name="slug"
							defaultValue={post?.slug}
							className="font-mono"
						/>
					</div>
					<div>
						<label htmlFor={`${id}-summary`} className={labelClass}>
							{t.summary}
						</label>
						<Input
							id={`${id}-summary`}
							name="summary"
							defaultValue={post?.summary}
						/>
					</div>
					<div>
						<label htmlFor={`${id}-body`} className={labelClass}>
							{t.body}
						</label>
						<textarea
							id={`${id}-body`}
							name="body"
							rows={10}
							defaultValue={post?.paragraphs.join("\n\n")}
							aria-invalid={error}
							className="w-full rounded-md border border-input bg-card px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
						/>
					</div>
					<div>
						<label htmlFor={`${id}-codes`} className={labelClass}>
							{t.codes}
						</label>
						<Input
							id={`${id}-codes`}
							name="codes"
							defaultValue={post?.codes.join(", ")}
							placeholder={t.codesHint}
							className="font-mono"
						/>
					</div>
					<div>
						<label htmlFor={`${id}-status`} className={labelClass}>
							{t.status}
						</label>
						<select
							id={`${id}-status`}
							name="status"
							defaultValue={post?.status ?? "draft"}
							className="h-10 rounded-md border border-input bg-card px-3 text-sm"
						>
							<option value="draft">{t.draft}</option>
							<option value="published">{t.published}</option>
						</select>
					</div>
					{error && (
						<p role="alert" className="font-semibold text-destructive">
							{t.required}
						</p>
					)}
					<div className="flex flex-wrap gap-3">
						<Button type="submit">{t.save}</Button>
						<Link
							to="/yonetim/yazilar"
							className="inline-flex h-10 items-center rounded-md border border-input bg-card px-4 text-sm font-semibold hover:bg-accent"
						>
							{t.cancel}
						</Link>
					</div>
				</form>
			</Sheet>
			{post && (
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
						onClick={() => {
							actions.deletePost(post.id);
							navigate({ to: "/yonetim/yazilar" });
						}}
					>
						{t.delete}
					</Button>
				</Sheet>
			)}
		</>
	);
}
