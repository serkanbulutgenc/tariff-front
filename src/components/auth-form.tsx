import { Link, useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, pageNarrowClass, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { logIn, resendCode, signUp, verifyEmail } from "#/lib/auth/api";
import { useAuth } from "#/lib/auth/store";
import { messages } from "#/lib/messages";

const text = messages.auth;

/** Login, register, and the code step that follows an unverified e-mail. */
export function AuthForm({ mode }: { mode: "login" | "register" }) {
	const { pending, email } = useAuth();
	return (
		<main className={`${pageNarrowClass} max-w-lg`}>
			{pending ? (
				<VerifyStep email={email ?? ""} />
			) : (
				<Credentials mode={mode} />
			)}
		</main>
	);
}

function Credentials({ mode }: { mode: "login" | "register" }) {
	const id = useId();
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const register = mode === "register";

	return (
		<>
			<Sheet
				id={`${id}-heading`}
				label={register ? text.registerHeading : text.loginHeading}
				copy="blue"
				as="h1"
			>
				<form
					className="space-y-4"
					noValidate
					onSubmit={async (event) => {
						event.preventDefault();
						const form = new FormData(event.currentTarget);
						const address = String(form.get("email") ?? "").trim();
						const password = String(form.get("password") ?? "");
						if (!/^\S+@\S+\.\S+$/.test(address) || password.length < 8) {
							setError(text.invalidInput);
							return;
						}
						setBusy(true);
						setError(null);
						try {
							const result = register
								? await signUp(address, password)
								: await logIn(address, password);
							if (result === "ok") navigate({ to: "/profil" });
							else if (result === "invalid")
								setError(register ? text.signupInvalid : text.loginInvalid);
							else if (result === "limited") setError(text.limited);
							else if (result === "failed") setError(text.failed);
							// "verify": the store now holds the pending session, which
							// swaps this form for the code step.
						} catch {
							setError(text.failed);
						} finally {
							setBusy(false);
						}
					}}
				>
					<Field label={text.email} htmlFor={`${id}-email`}>
						<Input
							id={`${id}-email`}
							name="email"
							type="email"
							autoComplete="email"
							aria-invalid={error !== null}
							aria-describedby={error ? `${id}-error` : undefined}
						/>
					</Field>
					<Field
						label={text.password}
						htmlFor={`${id}-password`}
						hint={register ? text.passwordHint : undefined}
					>
						<Input
							id={`${id}-password`}
							name="password"
							type="password"
							autoComplete={register ? "new-password" : "current-password"}
							aria-invalid={error !== null}
						/>
					</Field>
					{error && (
						<p
							id={`${id}-error`}
							role="alert"
							className="font-semibold text-destructive"
						>
							{error}
						</p>
					)}
					<Button type="submit" className="w-full" disabled={busy}>
						{register ? text.submitRegister : text.submitLogin}
					</Button>
				</form>
				<p className="mt-4 text-sm">
					<Link to={register ? "/giris" : "/kayit"} className="underline">
						{register ? text.toLogin : text.toRegister}
					</Link>
				</p>
			</Sheet>
		</>
	);
}

function VerifyStep({ email }: { email: string }) {
	const id = useId();
	const navigate = useNavigate();
	const [error, setError] = useState<string | null>(null);
	const [note, setNote] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	return (
		<Sheet id={`${id}-heading`} label={text.verifyHeading} copy="green" as="h1">
			<p className="mb-4 text-sm">
				<span className="font-mono font-bold">{email}</span> {text.verifyBody}
			</p>
			<form
				className="space-y-4"
				noValidate
				onSubmit={async (event) => {
					event.preventDefault();
					const code = String(
						new FormData(event.currentTarget).get("code") ?? "",
					).trim();
					setBusy(true);
					setNote(null);
					try {
						const result = await verifyEmail(code);
						if (result === "ok") navigate({ to: "/profil" });
						else if (result === "limited") setError(text.limited);
						else setError(text.codeInvalid);
					} catch {
						setError(text.failed);
					} finally {
						setBusy(false);
					}
				}}
			>
				<Field label={text.code} htmlFor={`${id}-code`}>
					<Input
						id={`${id}-code`}
						name="code"
						inputMode="numeric"
						autoComplete="one-time-code"
						maxLength={6}
						className="font-mono tracking-widest"
						aria-invalid={error !== null}
					/>
				</Field>
				{error && (
					<p role="alert" className="font-semibold text-destructive">
						{error}
					</p>
				)}
				{note && (
					<output className="block text-sm font-semibold">{note}</output>
				)}
				<div className="flex flex-wrap gap-3">
					<Button type="submit" disabled={busy}>
						{text.submitVerify}
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={async () => {
							setError(null);
							setNote(
								(await resendCode()) === "ok" ? text.resent : text.failed,
							);
						}}
					>
						{text.resend}
					</Button>
				</div>
			</form>
		</Sheet>
	);
}
