import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { formProps, TextField } from "#/components/form-field";
import { Problems, problems } from "#/components/problems";
import { Button } from "#/components/ui/button";
import type { AuthResult } from "#/lib/auth";
import { messages } from "#/lib/messages";
import { browserAuth } from "#/lib/session";
import { code, on } from "#/lib/validators";

/** The second step of a login, for a Hesap with an authenticator app. */
export function TotpForm({
	setSession,
}: {
	setSession: (result: AuthResult) => void;
}) {
	const [errors, setErrors] = useState<string[]>([]);
	const navigate = useNavigate();
	const form = useForm({
		defaultValues: { code: "" },
		onSubmit: async ({ value }) => {
			setErrors([]);
			const result = await browserAuth().totp(value.code.trim());
			if (result.status !== "authenticated") {
				setErrors(problems(result));
				return;
			}
			setSession(result);
			await navigate({ to: "/" });
		},
	});

	async function startOver() {
		const result = await browserAuth().logout();
		if (result.status === "anonymous") setSession(result);
		else setErrors(problems(result));
	}

	return (
		<form {...formProps(form)} className="mt-4 flex flex-col gap-4">
			<p className="text-sm">{messages.totp.enter}</p>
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
			<form.Subscribe selector={(state) => state.isSubmitting}>
				{(submitting) => (
					<Button type="submit" disabled={submitting}>
						{messages.auth.verify}
					</Button>
				)}
			</form.Subscribe>
			<Button type="button" variant="link" onClick={startOver}>
				{messages.auth.startOver}
			</Button>
		</form>
	);
}
