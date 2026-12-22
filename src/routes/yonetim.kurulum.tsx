import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import QRCode from "qrcode";
import { useId, useState } from "react";
import { Field, pageFormClass, Sheet } from "#/components/box";
import { NotFound } from "#/components/fallbacks";
import { Problems, problems } from "#/components/problems";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";

/** Where a staff Hesap sets up its authenticator app, to become a Yönetici. */
export const Route = createFileRoute("/yonetim/kurulum")({
	component: SetupPage,
});

function SetupPage() {
	const { session, setSession } = useSession();
	const [added, setAdded] = useState(false);

	if (added) {
		return (
			<Shell>
				<p className="mt-4">{messages.totp.added}</p>
				<Link to="/giris" className="mt-4 inline-block underline">
					{messages.auth.login}
				</Link>
			</Shell>
		);
	}
	if (!session) return null;
	if (session.status !== "authenticated") return <NotFound />;

	async function done() {
		setAdded(true);
		// This Oturum was opened without a code, so it is of no use any more.
		const result = await browserAuth().logout();
		if (result.status === "anonymous") setSession(result);
	}

	return <Setup email={session.email} onAdded={done} />;
}

function Shell({ children }: { children: React.ReactNode }) {
	return (
		<main className={pageFormClass}>
			<Sheet id="page-heading" label={messages.totp.heading} as="h1">
				{children}
			</Sheet>
		</main>
	);
}

function Setup({ email, onAdded }: { email: string; onAdded: () => void }) {
	const { data } = useQuery({
		queryKey: ["new-authenticator", email],
		queryFn: async () => {
			const offer = await browserAuth().newAuthenticator();
			if (!offer) return null;
			return { ...offer, image: await QRCode.toDataURL(offer.url) };
		},
		// Each request makes a new key: ask once.
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: 0,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
		retry: false,
	});
	const [errors, setErrors] = useState<string[]>([]);
	const id = useId();
	const form = useForm({
		defaultValues: { password: "", code: "" },
		onSubmit: async ({ value }) => {
			setErrors([]);
			const result = await browserAuth().addAuthenticator(
				value.password,
				value.code.trim(),
			);
			if (result.status === "added") onAdded();
			else setErrors(problems(result));
		},
	});

	if (data === undefined) return null;
	if (data === null) return <NotFound />;

	return (
		<Shell>
			<p className="mt-4 text-sm">{messages.totp.setup}</p>
			<img
				src={data.image}
				alt={messages.totp.qr}
				width={200}
				height={200}
				className="mt-4"
			/>
			<p className="mt-4 text-sm">
				{messages.totp.key}:{" "}
				<code data-slot="totp-key" className="break-all">
					{data.secret}
				</code>
			</p>
			<form
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					form.handleSubmit();
				}}
				className="mt-4 flex flex-col gap-2"
			>
				<form.Field name="password">
					{(field) => (
						<>
							<Field label={messages.auth.password} htmlFor={`${id}-password`}>
								<Input
									id={`${id}-password`}
									name={field.name}
									type="password"
									autoComplete="current-password"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
									required
								/>
							</Field>
						</>
					)}
				</form.Field>
				<form.Field name="code">
					{(field) => (
						<>
							<Field label={messages.auth.code} htmlFor={`${id}-code`}>
								<Input
									id={`${id}-code`}
									name={field.name}
									inputMode="numeric"
									autoComplete="one-time-code"
									pattern="\s*[0-9]{6}\s*"
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
									required
								/>
							</Field>
						</>
					)}
				</form.Field>
				<Problems list={errors} />
				<form.Subscribe selector={(state) => state.isSubmitting}>
					{(submitting) => (
						<Button type="submit" disabled={submitting}>
							{messages.totp.add}
						</Button>
					)}
				</form.Subscribe>
			</form>
		</Shell>
	);
}
