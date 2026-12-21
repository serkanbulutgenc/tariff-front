import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, MockNote, pageNarrowClass, Sheet } from "#/components/box";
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
		<main className={`${pageNarrowClass} max-w-lg`}>
			<Sheet
				id={`${id}-heading`}
				label={register ? text.registerHeading : text.loginHeading}
				copy="blue"
				as="h1"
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
						<Field label={text.name} htmlFor={`${id}-name`}>
							<Input id={`${id}-name`} name="name" autoComplete="name" />
						</Field>
					)}
					<Field label={text.email} htmlFor={`${id}-email`}>
						<Input
							id={`${id}-email`}
							name="email"
							type="email"
							autoComplete="email"
							aria-invalid={error}
							aria-describedby={error ? `${id}-error` : undefined}
						/>
					</Field>
					<Field
						label={text.password}
						htmlFor={`${id}-password`}
						hint={<span id={`${id}-hint`}>{text.passwordHint}</span>}
					>
						<Input
							id={`${id}-password`}
							name="password"
							type="password"
							autoComplete={register ? "new-password" : "current-password"}
							aria-invalid={error}
							aria-describedby={`${id}-hint`}
						/>
					</Field>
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
