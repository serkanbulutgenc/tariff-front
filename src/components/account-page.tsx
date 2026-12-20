import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type FormEvent, useId, useState } from "react";
import { useRequest } from "#/components/auth-page";
import { Problems, problems } from "#/components/problems";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { accountClient } from "#/lib/account";
import type { MeResult } from "#/lib/me";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";

/** The Üye's own page: password, e-mail address, their data, deletion. */
export function AccountPage() {
	const { session, setSession } = useSession();
	const queryClient = useQueryClient();
	const [deleted, setDeleted] = useState(false);

	function onDeleted() {
		setDeleted(true);
		setSession({ status: "anonymous" });
		// Nothing of the deleted Hesap stays in memory.
		queryClient.removeQueries({ queryKey: ["me"] });
	}

	return (
		<main className="mx-auto max-w-sm px-4 py-6 sm:p-8">
			<h1 className="text-2xl font-bold">{messages.account.heading}</h1>
			{session?.status === "authenticated" ? (
				<>
					<PasswordSection setSession={setSession} />
					<EmailSection email={session.email} setSession={setSession} />
					<ExportSection setSession={setSession} />
					<DeleteSection setSession={setSession} onDeleted={onDeleted} />
				</>
			) : deleted ? (
				<output className="mt-4 block">{messages.account.deleted}</output>
			) : session ? (
				<p className="mt-4">
					{messages.account.loginNeeded}{" "}
					<Link to="/giris" className="underline">
						{messages.auth.login}
					</Link>
				</p>
			) : null}
		</main>
	);
}

type SessionSetter = Pick<ReturnType<typeof useSession>, "setSession">;

function PasswordSection({ setSession }: SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const [notice, setNotice] = useState("");
	const { busy, run } = useRequest();
	const id = useId();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const element = event.currentTarget;
		const form = new FormData(element);
		setErrors([]);
		setNotice("");
		run(async () => {
			const result = await browserAuth().changePassword(
				String(form.get("current")),
				String(form.get("password")),
			);
			setErrors(problems(result));
			if (result.status === "authenticated") {
				element.reset();
				setNotice(messages.account.passwordDone);
			} else if (result.status === "anonymous") {
				// This Oturum ended elsewhere.
				setSession(result);
			}
		});
	}

	return (
		<section aria-labelledby={`${id}-heading`} className="mt-6">
			<h2 id={`${id}-heading`} className="text-lg font-semibold">
				{messages.account.passwordHeading}
			</h2>
			<form
				method="post"
				onSubmit={submit}
				className="mt-2 flex flex-col gap-2"
			>
				<Label htmlFor={`${id}-current`}>
					{messages.account.currentPassword}
				</Label>
				<Input
					id={`${id}-current`}
					name="current"
					type="password"
					autoComplete="current-password"
					required
				/>
				<Label htmlFor={`${id}-new`}>{messages.account.newPassword}</Label>
				<Input
					id={`${id}-new`}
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
				<output className="text-sm">{notice}</output>
				<Button type="submit" disabled={busy}>
					{messages.account.setPassword}
				</Button>
			</form>
		</section>
	);
}

function EmailSection({
	email,
	setSession,
}: { email: string } & SessionSetter) {
	const queryClient = useQueryClient();
	const [notice, setNotice] = useState("");
	const id = useId();
	const key = ["pendingEmail", email];
	// Kept by the server, so a reload comes back to the code.
	const { data: pending } = useQuery({
		queryKey: key,
		queryFn: () => browserAuth().pendingEmail(),
		retry: false,
	});
	const setPending = (next: string | null) =>
		queryClient.setQueryData(key, next);

	return (
		<section aria-labelledby={`${id}-heading`} className="mt-8">
			<h2 id={`${id}-heading`} className="text-lg font-semibold">
				{messages.account.emailHeading}
			</h2>
			<p className="mt-2 text-sm break-all">
				{messages.account.currentEmail}: {email}
			</p>
			<output className="text-sm">{notice}</output>
			{pending ? (
				<EmailCodeForm
					pending={pending}
					setPending={setPending}
					onDone={(result) => {
						setNotice(messages.account.emailDone);
						setSession(result);
					}}
				/>
			) : (
				<EmailForm
					onSent={(next) => {
						setNotice("");
						setPending(next);
					}}
				/>
			)}
		</section>
	);
}

function EmailForm({ onSent }: { onSent: (email: string) => void }) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const id = useId();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = new FormData(event.currentTarget);
		const email = String(form.get("email")).trim().toLowerCase();
		setErrors([]);
		run(async () => {
			const result = await browserAuth().changeEmail(
				email,
				String(form.get("password")),
			);
			setErrors(problems(result));
			if (result.status === "verify") onSent(email);
		});
	}

	return (
		<form method="post" onSubmit={submit} className="mt-2 flex flex-col gap-2">
			<Label htmlFor={`${id}-email`}>{messages.account.newEmail}</Label>
			<Input
				id={`${id}-email`}
				name="email"
				type="email"
				autoComplete="email"
				required
			/>
			<Label htmlFor={`${id}-password`}>
				{messages.account.currentPassword}
			</Label>
			<Input
				id={`${id}-password`}
				name="password"
				type="password"
				autoComplete="current-password"
				required
			/>
			<Problems list={errors} />
			<Button type="submit" disabled={busy}>
				{messages.account.changeEmail}
			</Button>
		</form>
	);
}

function EmailCodeForm({
	pending,
	setPending,
	onDone,
}: {
	pending: string;
	setPending: (email: string | null) => void;
	onDone: (result: { status: "authenticated"; email: string }) => void;
}) {
	const [errors, setErrors] = useState<string[]>([]);
	const [notice, setNotice] = useState("");
	const [voided, setVoided] = useState(false);
	const { busy, run } = useRequest();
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
				onDone(result);
				return;
			}
			// Three wrong tries, or 15 minutes, void the code.
			const gone =
				result.status === "gone" ||
				(result.status === "invalid" && (await auth.pendingEmail()) === null);
			setVoided(gone);
			setErrors(gone ? [messages.account.emailVoid] : problems(result));
		});
	}

	function resend() {
		setErrors([]);
		setNotice("");
		run(async () => {
			const result = await browserAuth().resend();
			if (result.status === "verify") setNotice(messages.auth.resent);
			else setErrors(problems(result));
		});
	}

	function cancel() {
		setErrors([]);
		run(async () => {
			// A void code leaves nothing on the server to drop.
			const result = voided
				? undefined
				: await browserAuth().cancelEmailChange(pending);
			if (!result || result.status === "verify") setPending(null);
			else setErrors(problems(result));
		});
	}

	return (
		<form method="post" onSubmit={submit} className="mt-2 flex flex-col gap-2">
			<p className="text-sm break-all">
				{pending} {messages.account.emailCodeSent}
			</p>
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
			<Button type="button" variant="link" disabled={busy} onClick={cancel}>
				{messages.account.cancel}
			</Button>
		</form>
	);
}

const browserAccount = () =>
	accountClient({
		baseUrl: "",
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});

/** A form that asks for the password again before doing `send`. */
function ConfirmForm<T>({
	button,
	variant,
	send,
	onDone,
	setSession,
}: {
	button: string;
	variant?: "destructive";
	send: (password: string) => Promise<MeResult<T>>;
	onDone: (data: T) => void;
} & SessionSetter) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const id = useId();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const element = event.currentTarget;
		const password = String(new FormData(element).get("password"));
		setErrors([]);
		run(async () => {
			const result = await send(password);
			if (result.status === "ok") {
				element.reset();
				onDone(result.data);
			} else if (result.status === "anonymous") {
				// This Oturum ended elsewhere.
				setSession(result);
			} else {
				setErrors([
					result.status === "error" ? messages.account.failed : result.message,
				]);
			}
		});
	}

	return (
		<form method="post" onSubmit={submit} className="mt-2 flex flex-col gap-2">
			<Label htmlFor={id}>{messages.account.currentPassword}</Label>
			<Input
				id={id}
				name="password"
				type="password"
				autoComplete="current-password"
				required
			/>
			<Problems list={errors} />
			<Button type="submit" variant={variant} disabled={busy}>
				{button}
			</Button>
		</form>
	);
}

/** Hands the browser a file of `data`. */
function save(data: unknown) {
	const url = URL.createObjectURL(
		new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
	);
	const link = document.createElement("a");
	link.href = url;
	link.download = "gtip-tarife-verilerim.json";
	link.click();
	// Not at once: some browsers read it after the click returns.
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function ExportSection({ setSession }: SessionSetter) {
	const [notice, setNotice] = useState("");
	const id = useId();

	return (
		<section aria-labelledby={`${id}-heading`} className="mt-8">
			<h2 id={`${id}-heading`} className="text-lg font-semibold">
				{messages.account.exportHeading}
			</h2>
			<p className="mt-2 text-sm">{messages.account.exportHint}</p>
			<ConfirmForm
				button={messages.account.download}
				setSession={setSession}
				send={(password) => {
					setNotice("");
					return browserAccount().download(password);
				}}
				onDone={(data) => {
					save(data);
					setNotice(messages.account.downloaded);
				}}
			/>
			<output className="text-sm">{notice}</output>
		</section>
	);
}

function DeleteSection({
	setSession,
	onDeleted,
}: { onDeleted: () => void } & SessionSetter) {
	const id = useId();

	return (
		<section aria-labelledby={`${id}-heading`} className="mt-8">
			<h2 id={`${id}-heading`} className="text-lg font-semibold">
				{messages.account.deleteHeading}
			</h2>
			<p className="mt-2 text-sm">{messages.account.deleteWarning}</p>
			<ConfirmForm
				button={messages.account.delete}
				variant="destructive"
				setSession={setSession}
				send={(password) => browserAccount().remove(password)}
				onDone={onDeleted}
			/>
		</section>
	);
}
