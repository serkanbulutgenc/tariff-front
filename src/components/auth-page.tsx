import { Link, useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useId, useState } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { type AuthResult, authErrorMessage } from "#/lib/auth";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";

type Mode = "login" | "signup";

/** What to tell about a result that did not get the visitor further. */
export function problems(result: AuthResult): string[] {
	switch (result.status) {
		case "invalid":
			return [...new Set(result.errors.map(authErrorMessage))];
		case "rateLimited":
			return [messages.auth.rateLimited];
		case "error":
		case "gone":
			return [messages.auth.errors.other];
		default:
			return [];
	}
}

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

export function Problems({ list }: { list: string[] }) {
	return (
		<div role="alert" className="mt-3 text-sm font-medium">
			{list.map((problem) => (
				<p key={problem}>{problem}</p>
			))}
		</div>
	);
}

/** Login and sign-up; both go on to the code, on this same screen. */
export function AuthPage({ mode }: { mode: Mode }) {
	const { session, setSession } = useSession();
	const heading =
		session?.status === "verify"
			? messages.auth.verifyHeading
			: messages.auth[mode];

	return (
		<main className="mx-auto max-w-sm px-4 py-6 sm:p-8">
			<h1 className="text-2xl font-bold">{heading}</h1>
			{session?.status === "authenticated" ? (
				<p className="mt-4">
					{messages.auth.loggedIn}{" "}
					<Link to="/" className="underline">
						{messages.tariff.home}
					</Link>
				</p>
			) : session?.status === "verify" ? (
				<CodeForm setSession={setSession} />
			) : (
				<CredentialsForm mode={mode} setSession={setSession} />
			)}
		</main>
	);
}

type SessionSetter = { setSession: (result: AuthResult) => void };

function CredentialsForm({ mode, setSession }: { mode: Mode } & SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const navigate = useNavigate();
	const id = useId();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const credentials = {
			email: String(form.get("email")),
			password: String(form.get("password")),
		};
		setErrors([]);
		run(async () => {
			const result = await browserAuth()[mode](credentials);
			setErrors(problems(result));
			if (result.status === "verify" || result.status === "authenticated") {
				setSession(result);
			}
			if (result.status === "authenticated") await navigate({ to: "/" });
		});
	}

	return (
		// "post", so that a password never lands in a URL.
		<form method="post" onSubmit={submit} className="mt-4 flex flex-col gap-2">
			<Label htmlFor={`${id}-email`}>{messages.auth.email}</Label>
			<Input
				id={`${id}-email`}
				name="email"
				type="email"
				autoComplete="email"
				required
			/>
			<Label htmlFor={`${id}-password`}>{messages.auth.password}</Label>
			<Input
				id={`${id}-password`}
				name="password"
				type="password"
				autoComplete={mode === "login" ? "current-password" : "new-password"}
				aria-describedby={mode === "signup" ? `${id}-hint` : undefined}
				required
			/>
			{mode === "signup" && (
				<p id={`${id}-hint`} className="text-sm text-muted-foreground">
					{messages.auth.passwordHint}
				</p>
			)}
			<Problems list={errors} />
			<Button type="submit" disabled={busy}>
				{messages.auth[mode]}
			</Button>
			{mode === "login" && (
				<p className="text-sm">
					<Link to="/parola-sifirla" className="underline">
						{messages.account.forgot}
					</Link>
				</p>
			)}
			<p className="text-sm">
				<Link to={mode === "login" ? "/kayit" : "/giris"} className="underline">
					{mode === "login"
						? messages.auth.noAccount
						: messages.auth.haveAccount}
				</Link>
			</p>
			{mode === "signup" && (
				<p className="text-sm">
					<Link to="/gizlilik" className="underline">
						{messages.privacy.title}
					</Link>
				</p>
			)}
		</form>
	);
}

function CodeForm({ setSession }: SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const [notice, setNotice] = useState("");
	const { busy, run } = useRequest();
	const navigate = useNavigate();
	const id = useId();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const code = String(new FormData(event.currentTarget).get("code")).trim();
		setErrors([]);
		setNotice("");
		run(async () => {
			const auth = browserAuth();
			const result = await auth.verify(code);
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
	}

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
		<form method="post" onSubmit={submit} className="mt-4 flex flex-col gap-2">
			<p className="text-sm">{messages.auth.codeSent}</p>
			<Label htmlFor={id}>{messages.auth.code}</Label>
			<Input
				id={id}
				name="code"
				inputMode="numeric"
				autoComplete="one-time-code"
				pattern="\s*[0-9]{6}\s*"
				required
			/>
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
