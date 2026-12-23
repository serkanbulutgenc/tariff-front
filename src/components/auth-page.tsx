import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { pageFormClass, Sheet } from "#/components/box";
import { formProps, TextField } from "#/components/form-field";
import { Problems, problems } from "#/components/problems";
import { TotpForm } from "#/components/totp-form";
import { Button } from "#/components/ui/button";
import type { AuthResult } from "#/lib/auth";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";
import { code, email, newPassword, on, required } from "#/lib/validators";

type Mode = "login" | "signup";

/** Runs one request at a time; false before the page can handle a submit. */
export function useRequest() {
	const [busy, setBusy] = useState(true);
	useEffect(() => setBusy(false), []);
	const run = async (request: () => Promise<void>) => {
		setBusy(true);
		try {
			await request();
		} finally {
			setBusy(false);
		}
	};
	return { busy, run };
}

/** Login and sign-up; both go on to the code, on this same screen. */
export function AuthPage({ mode }: { mode: Mode }) {
	const { session, setSession } = useSession();
	const heading =
		session?.status === "verify"
			? messages.auth.verifyHeading
			: session?.status === "totp"
				? messages.totp.heading
				: messages.auth[mode];

	return (
		<main className={pageFormClass}>
			<Sheet id="auth-heading" label={heading} as="h1">
				{session?.status === "authenticated" ? (
					<p className="mt-4">
						{messages.auth.loggedIn}{" "}
						<Link to="/" className="underline">
							{messages.tariff.home}
						</Link>
					</p>
				) : session?.status === "verify" ? (
					<CodeForm setSession={setSession} />
				) : session?.status === "totp" ? (
					<TotpForm setSession={setSession} />
				) : (
					<CredentialsForm mode={mode} setSession={setSession} />
				)}
			</Sheet>
		</main>
	);
}

type SessionSetter = { setSession: (result: AuthResult) => void };

function CredentialsForm({ mode, setSession }: { mode: Mode } & SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const navigate = useNavigate();
	const form = useForm({
		defaultValues: { email: "", password: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			return run(async () => {
				const result = await browserAuth()[mode]({
					email: value.email.trim(),
					password: value.password,
				});
				setErrors(problems(result));
				if (["verify", "totp", "authenticated"].includes(result.status)) {
					setSession(result);
				}
				if (result.status === "authenticated") await navigate({ to: "/" });
			});
		},
	});

	return (
		// "post", so that a password never lands in a URL.
		<form {...formProps(form)} className="flex flex-col gap-4">
			<form.Field name="email" validators={on(email)}>
				{(field) => (
					<TextField
						field={field}
						label={messages.auth.email}
						type="email"
						autoComplete="email"
					/>
				)}
			</form.Field>
			<form.Field
				name="password"
				validators={on(mode === "signup" ? newPassword : required)}
			>
				{(field) => (
					<TextField
						field={field}
						label={messages.auth.password}
						type="password"
						autoComplete={
							mode === "login" ? "current-password" : "new-password"
						}
						hint={mode === "signup" ? messages.auth.passwordHint : undefined}
					/>
				)}
			</form.Field>
			<Problems list={errors} />
			<Button type="submit" disabled={busy}>
				{messages.auth[mode]}
			</Button>
			<div className="flex flex-col gap-2 text-center text-sm">
				{mode === "login" && (
					<Link to="/parola-sifirla" className="underline">
						{messages.account.forgot}
					</Link>
				)}
				<Link to={mode === "login" ? "/kayit" : "/giris"} className="underline">
					{mode === "login"
						? messages.auth.noAccount
						: messages.auth.haveAccount}
				</Link>
				{mode === "signup" && (
					<Link to="/gizlilik" className="underline">
						{messages.privacy.title}
					</Link>
				)}
			</div>
		</form>
	);
}

function CodeForm({ setSession }: SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const [notice, setNotice] = useState("");
	const { busy, run } = useRequest();
	const navigate = useNavigate();
	const form = useForm({
		defaultValues: { code: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			setNotice("");
			return run(async () => {
				const auth = browserAuth();
				const result = await auth.verify(value.code.trim());
				if (result.status === "authenticated") {
					setSession(result);
					await navigate({ to: "/" });
					return;
				}
				// Three wrong tries, or 15 minutes, void the code.
				const voided =
					result.status === "gone" ||
					(result.status === "invalid" &&
						(await auth.session()).status === "anonymous");
				setErrors(voided ? [messages.auth.codeVoid] : problems(result));
			});
		},
	});

	function resend() {
		setErrors([]);
		setNotice("");
		run(async () => {
			const result = await browserAuth().resend();
			if (result.status === "verify") setNotice(messages.auth.resent);
			else if (result.status === "gone") setErrors([messages.auth.noResend]);
			else setErrors(problems(result));
		});
	}

	function startOver() {
		run(async () => {
			const result = await browserAuth().logout();
			if (result.status === "anonymous") setSession(result);
			else setErrors(problems(result));
		});
	}

	return (
		<form {...formProps(form)} className="flex flex-col gap-4">
			<p className="text-sm">{messages.auth.codeSent}</p>
			<form.Field name="code" validators={on(code)}>
				{(field) => (
					<TextField
						field={field}
						label={messages.auth.code}
						inputMode="numeric"
						autoComplete="one-time-code"
					/>
				)}
			</form.Field>
			<Problems list={errors} />
			<output className="text-sm">{notice}</output>
			<Button type="submit" disabled={busy}>
				{messages.auth.verify}
			</Button>
			<Button type="button" variant="outline" disabled={busy} onClick={resend}>
				{messages.auth.resend}
			</Button>
			<Button type="button" variant="link" disabled={busy} onClick={startOver}>
				{messages.auth.startOver}
			</Button>
		</form>
	);
}
