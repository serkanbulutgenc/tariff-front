import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { labelClass, MockNote, pageClass, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";

/** Login and register: one form, a name field only when registering. */
export function AuthForm({
	mode,
	onSubmit,
}: {
	mode: "login" | "register";
	onSubmit: (values: { email: string; name: string }) => void;
}) {
	const id = useId();
	const [error, setError] = useState(false);
	const register = mode === "register";
	const text = messages.auth;

	return (
		<main className={`${pageClass} max-w-lg`}>
			<Sheet
				id={`${id}-heading`}
				label={register ? text.registerHeading : text.loginHeading}
				copy="blue"
			>
				<form
					className="space-y-4"
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						const form = new FormData(event.currentTarget);
						const email = String(form.get("email") ?? "").trim();
						const password = String(form.get("password") ?? "");
						if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
							setError(true);
							return;
						}
						onSubmit({ email, name: String(form.get("name") ?? "") });
					}}
				>
					{register && (
						<div>
							<label htmlFor={`${id}-name`} className={labelClass}>
								{text.name}
							</label>
							<Input id={`${id}-name`} name="name" autoComplete="name" />
						</div>
					)}
					<div>
						<label htmlFor={`${id}-email`} className={labelClass}>
							{text.email}
						</label>
						<Input
							id={`${id}-email`}
							name="email"
							type="email"
							autoComplete="email"
							aria-invalid={error}
							aria-describedby={error ? `${id}-error` : undefined}
						/>
					</div>
					<div>
						<label htmlFor={`${id}-password`} className={labelClass}>
							{text.password}
						</label>
						<Input
							id={`${id}-password`}
							name="password"
							type="password"
							autoComplete={register ? "new-password" : "current-password"}
							aria-invalid={error}
							aria-describedby={`${id}-hint`}
						/>
						<p id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
							{text.passwordHint}
						</p>
					</div>
					{error && (
						<p
							id={`${id}-error`}
							role="alert"
							className="font-semibold text-destructive"
						>
							{text.invalid}
						</p>
					)}
					<Button type="submit" className="w-full">
						{register ? text.submitRegister : text.submitLogin}
					</Button>
				</form>
				<p className="mt-4 text-sm">
					<Link to={register ? "/giris" : "/kayit"} className="underline">
						{register ? text.toLogin : text.toRegister}
					</Link>
				</p>
			</Sheet>
			<div className="mt-4 space-y-3">
				<MockNote />
				<p className="text-sm text-muted-foreground">{text.demoHint}</p>
			</div>
		</main>
	);
}
