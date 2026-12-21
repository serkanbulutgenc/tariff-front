import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { useYaziActions } from "#/lib/api/admin-queries";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/yonetim/yazilar/yeni")({
	component: NewPost,
});

const t = messages.admin.posts;

function NewPost() {
	const id = useId();
	const navigate = useNavigate();
	const { create } = useYaziActions();
	const [error, setError] = useState<string | null>(null);

	return (
		<Sheet id={`${id}-h`} label={t.newHeading}>
			<form
				className="grid max-w-xl gap-4"
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					const title = String(
						new FormData(event.currentTarget).get("title") ?? "",
					).trim();
					if (!title) {
						setError(t.required);
						return;
					}
					setError(null);
					create.mutate(title, {
						onSuccess: (yazi) =>
							navigate({
								to: "/yonetim/yazilar/$id",
								params: { id: String(yazi.id) },
							}),
						onError: () => setError(t.failed),
					});
				}}
			>
				<Field label={t.newTitle} htmlFor={`${id}-title`}>
					<Input
						id={`${id}-title`}
						name="title"
						aria-invalid={error !== null}
					/>
				</Field>
				{error && (
					<p role="alert" className="font-semibold text-destructive">
						{error}
					</p>
				)}
				<div>
					<Button type="submit" disabled={create.isPending}>
						{t.create}
					</Button>
				</div>
			</form>
		</Sheet>
	);
}
