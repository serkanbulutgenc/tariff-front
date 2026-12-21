import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { deleteAccount, exportAccount } from "#/lib/api/member-queries";
import { setAuth } from "#/lib/auth/store";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/profil/ayarlar")({
	component: Settings,
});

const text = messages.profile;

function Settings() {
	const id = useId();
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);

	/** Both actions ask for the password again, as the API requires. */
	function password(form: HTMLFormElement): string | null {
		const value = String(new FormData(form).get("password") ?? "");
		if (!value) {
			setError(text.passwordNeeded);
			return null;
		}
		setError(null);
		return value;
	}

	return (
		<>
			<Sheet id={`${id}-export`} label={text.exportHeading} copy="green">
				<p className="max-w-[60ch] text-sm">{text.exportBody}</p>
				<form
					className="mt-4 grid max-w-md gap-4"
					onSubmit={async (event) => {
						event.preventDefault();
						const value = password(event.currentTarget);
						if (value === null) return;
						try {
							const data = await exportAccount(value);
							const url = URL.createObjectURL(
								new Blob([JSON.stringify(data, null, 2)], {
									type: "application/json",
								}),
							);
							const link = document.createElement("a");
							link.href = url;
							link.download = "gtip-verilerim.json";
							link.click();
							URL.revokeObjectURL(url);
						} catch {
							setError(text.wrongPassword);
						}
					}}
				>
					<Field label={text.password} htmlFor={`${id}-pw`}>
						<Input
							id={`${id}-pw`}
							name="password"
							type="password"
							autoComplete="current-password"
						/>
					</Field>
					<div>
						<Button type="submit" variant="outline">
							{text.exportSubmit}
						</Button>
					</div>
				</form>
			</Sheet>
			{error && (
				<p role="alert" className="font-semibold text-destructive">
					{error}
				</p>
			)}
			{/* Destructive: alone, below everything else, outlined until pressed. */}
			<Sheet
				id={`${id}-danger`}
				label={text.dangerHeading}
				copy="pink"
				className="mt-12"
			>
				<p className="max-w-[60ch] text-sm">{text.dangerBody}</p>
				<form
					className="mt-4 grid max-w-md gap-4"
					onSubmit={async (event) => {
						event.preventDefault();
						const value = password(event.currentTarget);
						if (value === null) return;
						try {
							await deleteAccount(value);
							setAuth({
								token: null,
								pending: false,
								email: null,
								admin: null,
							});
							navigate({ to: "/" });
						} catch {
							setError(text.wrongPassword);
						}
					}}
				>
					<Field label={text.password} htmlFor={`${id}-pw2`}>
						<Input
							id={`${id}-pw2`}
							name="password"
							type="password"
							autoComplete="current-password"
						/>
					</Field>
					<div>
						<Button type="submit" variant="destructive">
							{text.dangerConfirm}
						</Button>
					</div>
				</form>
			</Sheet>
		</>
	);
}
