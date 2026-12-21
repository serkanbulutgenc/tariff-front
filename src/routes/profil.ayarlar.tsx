import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { labelClass, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";
import { actions, update, useMock } from "#/lib/mock/store";

export const Route = createFileRoute("/profil/ayarlar")({
	component: Settings,
});

function Settings() {
	const { session } = useMock();
	const id = useId();
	const navigate = useNavigate();
	const [done, setDone] = useState(false);
	const text = messages.profile;
	if (!session) return null;

	return (
		<>
			<Sheet id={`${id}-account`} label={text.settingsHeading}>
				<form
					className="grid max-w-md gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						const form = new FormData(event.currentTarget);
						actions.updateProfile(
							String(form.get("name")),
							String(form.get("email")),
						);
						setDone(true);
					}}
				>
					<div>
						<label htmlFor={`${id}-name`} className={labelClass}>
							{messages.auth.name}
						</label>
						<Input
							id={`${id}-name`}
							name="name"
							defaultValue={session.name}
							required
						/>
					</div>
					<div>
						<label htmlFor={`${id}-email`} className={labelClass}>
							{messages.auth.email}
						</label>
						<Input
							id={`${id}-email`}
							name="email"
							type="email"
							defaultValue={session.email}
							required
						/>
					</div>
					<div className="flex flex-wrap items-center gap-3">
						<Button type="submit">{text.settingsSave}</Button>
						{done && (
							<output className="text-sm font-semibold">
								{text.settingsSaved}
							</output>
						)}
					</div>
				</form>
			</Sheet>
			{/* Destructive: alone, below everything else, outlined until pressed. */}
			<Sheet
				id={`${id}-danger`}
				label={text.dangerHeading}
				copy="pink"
				className="mt-12"
			>
				<p className="max-w-[60ch] text-sm">{text.dangerBody}</p>
				<Button
					className="mt-4"
					variant="destructive"
					onClick={() => {
						update((s) => ({
							...s,
							session: null,
							saved: [],
							lists: [],
							history: [],
							bookmarks: [],
						}));
						navigate({ to: "/" });
					}}
				>
					{text.dangerConfirm}
				</Button>
			</Sheet>
		</>
	);
}
