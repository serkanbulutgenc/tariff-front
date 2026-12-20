import { Link } from "@tanstack/react-router";
import { type FormEvent, useId, useState } from "react";
import { useRequest } from "#/components/auth-page";
import { Problems, problems } from "#/components/problems";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";

/** A forgotten password: the address, then the code and the new password. */
export function PasswordResetPage() {
	const { session, setSession } = useSession();
	const [done, setDone] = useState(false);

	return (
		<main className="mx-auto max-w-sm px-4 py-6 sm:p-8">
			<h1 className="text-2xl font-bold">{messages.account.resetHeading}</h1>
			{done ? (
				<p className="mt-4">
					{messages.account.resetDone}{" "}
					<Link to="/giris" className="underline">
						{messages.auth.login}
					</Link>
				</p>
			) : session?.status === "authenticated" ? (
				<p className="mt-4">
					{messages.account.loggedInReset}{" "}
					<Link to="/hesap" className="underline">
						{messages.account.heading}
					</Link>
				</p>
			) : session?.status === "resetCode" ? (
				<NewPasswordForm
					setSession={setSession}
					onDone={() => {
						setDone(true);
						setSession({ status: "anonymous" });
					}}
				/>
			) : (
				<RequestForm setSession={setSession} />
			)}
		</main>
	);
}

type SessionSetter = Pick<ReturnType<typeof useSession>, "setSession">;

function RequestForm({ setSession }: SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const id = useId();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const email = String(new FormData(event.currentTarget).get("email"));
		setErrors([]);
		run(async () => {
			const result = await browserAuth().requestReset(email);
			setErrors(problems(result));
			if (result.status === "resetCode" || result.status === "authenticated") {
				setSession(result);
			}
		});
	}

	return (
		<form method="post" onSubmit={submit} className="mt-4 flex flex-col gap-2">
			<Label htmlFor={id}>{messages.auth.email}</Label>
			<Input id={id} name="email" type="email" autoComplete="email" required />
			<Problems list={errors} />
			<Button type="submit" disabled={busy}>
				{messages.account.sendCode}
			</Button>
		</form>
	);
}

function NewPasswordForm({
	setSession,
	onDone,
}: SessionSetter & { onDone: () => void }) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const id = useId();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const code = String(form.get("code")).trim();
		const password = String(form.get("password"));
		setErrors([]);
		run(async () => {
			const auth = browserAuth();
			const result = await auth.resetPassword(code, password);
			if (result.status === "anonymous") {
				onDone();
				return;
			}
			// Three wrong tries, or 15 minutes, void the code.
			const voided =
				result.status === "gone" ||
				(result.status === "invalid" &&
					(await auth.session()).status === "anonymous");
			setErrors(voided ? [messages.account.resetVoid] : problems(result));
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
			<p className="text-sm">{messages.account.resetSent}</p>
			<Label htmlFor={`${id}-code`}>{messages.auth.code}</Label>
			<Input
				id={`${id}-code`}
				name="code"
				inputMode="numeric"
				autoComplete="one-time-code"
				pattern="\s*[0-9]{6}\s*"
				required
			/>
			<Label htmlFor={`${id}-password`}>{messages.account.newPassword}</Label>
			<Input
				id={`${id}-password`}
				name="password"
				type="password"
				autoComplete="new-password"
				aria-describedby={`${id}-hint`}
				required
			/>
			<p id={`${id}-hint`} className="text-sm text-muted-foreground">
				{messages.auth.passwordHint}
			</p>
			<Problems list={errors} />
			<Button type="submit" disabled={busy}>
				{messages.account.setPassword}
			</Button>
			<Button type="button" variant="link" disabled={busy} onClick={startOver}>
				{messages.account.newCode}
			</Button>
		</form>
	);
}
