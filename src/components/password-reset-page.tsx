import { useForm } from "@tanstack/react-form";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useRequest } from "#/components/auth-page";
import { pageFormClass, Sheet } from "#/components/box";
import { formProps, TextField } from "#/components/form-field";
import { Problems, problems } from "#/components/problems";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";
import { code, email, newPassword, on } from "#/lib/validators";

/** A forgotten password: the address, then the code and the new password. */
export function PasswordResetPage() {
	const { session, setSession } = useSession();
	const [done, setDone] = useState(false);

	return (
		<main className={pageFormClass}>
			<Sheet id="reset-heading" label={messages.account.resetHeading} as="h1">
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
			</Sheet>
		</main>
	);
}

type SessionSetter = Pick<ReturnType<typeof useSession>, "setSession">;

function RequestForm({ setSession }: SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const form = useForm({
		defaultValues: { email: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			return run(async () => {
				const result = await browserAuth().requestReset(value.email.trim());
				setErrors(problems(result));
				if (
					result.status === "resetCode" ||
					result.status === "authenticated"
				) {
					setSession(result);
				}
			});
		},
	});

	return (
		<form {...formProps(form)} className="mt-4 flex flex-col gap-4">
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
	const form = useForm({
		defaultValues: { code: "", password: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			return run(async () => {
				const auth = browserAuth();
				const result = await auth.resetPassword(
					value.code.trim(),
					value.password,
				);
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
		},
	});

	function startOver() {
		run(async () => {
			const result = await browserAuth().logout();
			if (result.status === "anonymous") setSession(result);
			else setErrors(problems(result));
		});
	}

	return (
		<form {...formProps(form)} className="mt-4 flex flex-col gap-4">
			<p className="text-sm">{messages.account.resetSent}</p>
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
			<form.Field name="password" validators={on(newPassword)}>
				{(field) => (
					<TextField
						field={field}
						label={messages.account.newPassword}
						type="password"
						autoComplete="new-password"
						hint={messages.auth.passwordHint}
					/>
				)}
			</form.Field>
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
