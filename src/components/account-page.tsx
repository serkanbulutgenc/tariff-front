import { useForm } from "@tanstack/react-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { useRequest } from "#/components/auth-page";
import { pageAccountClass, Sheet } from "#/components/box";
import { formProps, TextField } from "#/components/form-field";
import { Problems, problems } from "#/components/problems";
import { Button } from "#/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { accountClient } from "#/lib/account";
import type { MeResult } from "#/lib/me";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";
import {
	code,
	email as emailCheck,
	newPassword,
	on,
	required,
} from "#/lib/validators";

/** The Üye's own page: e-mail, password, their data, deletion; one tab each. */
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
		<main className={pageAccountClass}>
			<h1 className="text-3xl font-extrabold">{messages.account.heading}</h1>
			{session?.status === "authenticated" ? (
				<>
					<p className="mt-1 text-sm break-all text-muted-foreground">
						{session.email}
					</p>
					<Tabs defaultValue="password" className="mt-6 gap-4">
						<TabsList className="w-full">
							<TabsTrigger value="password" className="flex-1">
								{messages.account.tabs.password}
							</TabsTrigger>
							<TabsTrigger value="email" className="flex-1">
								{messages.account.tabs.email}
							</TabsTrigger>
							<TabsTrigger value="data" className="flex-1">
								{messages.account.tabs.data}
							</TabsTrigger>
							<TabsTrigger value="delete" className="flex-1 text-destructive">
								{messages.account.tabs.delete}
							</TabsTrigger>
						</TabsList>
						<TabsContent value="password">
							<PasswordSection setSession={setSession} />
						</TabsContent>
						<TabsContent value="email">
							<EmailSection email={session.email} setSession={setSession} />
						</TabsContent>
						<TabsContent value="data">
							<ExportSection setSession={setSession} />
						</TabsContent>
						<TabsContent value="delete">
							<DeleteSection setSession={setSession} onDeleted={onDeleted} />
						</TabsContent>
					</Tabs>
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
	const form = useForm({
		defaultValues: { current: "", password: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			setNotice("");
			return run(async () => {
				const result = await browserAuth().changePassword(
					value.current,
					value.password,
				);
				setErrors(problems(result));
				if (result.status === "authenticated") {
					form.reset();
					setNotice(messages.account.passwordDone);
				} else if (result.status === "anonymous") {
					// This Oturum ended elsewhere.
					setSession(result);
				}
			});
		},
	});

	return (
		<Sheet id={`${id}-heading`} label={messages.account.passwordHeading}>
			<form {...formProps(form)} className="flex flex-col gap-4">
				<form.Field name="current" validators={on(required)}>
					{(field) => (
						<TextField
							field={field}
							label={messages.account.currentPassword}
							type="password"
							autoComplete="current-password"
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
				<output className="text-sm">{notice}</output>
				<Button type="submit" disabled={busy}>
					{messages.account.setPassword}
				</Button>
			</form>
		</Sheet>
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
		<Sheet id={`${id}-heading`} label={messages.account.emailHeading}>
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
		</Sheet>
	);
}

function EmailForm({ onSent }: { onSent: (email: string) => void }) {
	const [errors, setErrors] = useState<string[]>([]);
	const { busy, run } = useRequest();
	const form = useForm({
		defaultValues: { email: "", password: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			const address = value.email.trim().toLowerCase();
			return run(async () => {
				const result = await browserAuth().changeEmail(address, value.password);
				setErrors(problems(result));
				if (result.status === "verify") onSent(address);
			});
		},
	});

	return (
		<form {...formProps(form)} className="flex flex-col gap-4">
			<form.Field name="email" validators={on(emailCheck)}>
				{(field) => (
					<TextField
						field={field}
						label={messages.account.newEmail}
						type="email"
						autoComplete="email"
					/>
				)}
			</form.Field>
			<form.Field name="password" validators={on(required)}>
				{(field) => (
					<TextField
						field={field}
						label={messages.account.currentPassword}
						type="password"
						autoComplete="current-password"
					/>
				)}
			</form.Field>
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
	const form = useForm({
		defaultValues: { code: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			setNotice("");
			return run(async () => {
				const auth = browserAuth();
				const result = await auth.verify(value.code.trim());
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
		},
	});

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
		<form {...formProps(form)} className="flex flex-col gap-4">
			<p className="text-sm break-all">
				{pending} {messages.account.emailCodeSent}
			</p>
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
	const form = useForm({
		defaultValues: { password: "" },
		onSubmit: ({ value }) => {
			setErrors([]);
			return run(async () => {
				const result = await send(value.password);
				if (result.status === "ok") {
					form.reset();
					onDone(result.data);
				} else if (result.status === "anonymous") {
					// This Oturum ended elsewhere.
					setSession(result);
				} else {
					setErrors([
						result.status === "error"
							? messages.account.failed
							: result.message,
					]);
				}
			});
		},
	});

	return (
		<form {...formProps(form)} className="mt-4 flex flex-col gap-4">
			<form.Field name="password" validators={on(required)}>
				{(field) => (
					<TextField
						field={field}
						label={messages.account.currentPassword}
						type="password"
						autoComplete="current-password"
					/>
				)}
			</form.Field>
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
		<Sheet id={`${id}-heading`} label={messages.account.exportHeading}>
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
		</Sheet>
	);
}

function DeleteSection({
	setSession,
	onDeleted,
}: { onDeleted: () => void } & SessionSetter) {
	const id = useId();

	return (
		<Sheet
			id={`${id}-heading`}
			label={messages.account.deleteHeading}
			copy="pink"
		>
			<p className="mt-2 text-sm">{messages.account.deleteWarning}</p>
			<ConfirmForm
				button={messages.account.delete}
				variant="destructive"
				setSession={setSession}
				send={(password) => browserAccount().remove(password)}
				onDone={onDeleted}
			/>
		</Sheet>
	);
}
