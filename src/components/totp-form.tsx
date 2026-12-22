import { useForm } from "@tanstack/react-form";
import { useNavigate } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field } from "#/components/box";
import { Problems, problems } from "#/components/problems";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import type { AuthResult } from "#/lib/auth";
import { messages } from "#/lib/messages";
import { browserAuth } from "#/lib/session";

/** The second step of a login, for a Hesap with an authenticator app. */
export function TotpForm({
	setSession,
}: {
	setSession: (result: AuthResult) => void;
}) {
	const [errors, setErrors] = useState<string[]>([]);
	const navigate = useNavigate();
	const id = useId();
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
		<form
			method="post"
			onSubmit={(event) => {
				event.preventDefault();
				form.handleSubmit();
			}}
			className="mt-4 flex flex-col gap-2"
		>
			<p className="text-sm">{messages.totp.enter}</p>
			<form.Field name="code">
				{(field) => (
					<>
						<Field label={messages.auth.code} htmlFor={id}>
							<Input
								id={id}
								name={field.name}
								value={field.state.value}
								onBlur={field.handleBlur}
								onChange={(event) => field.handleChange(event.target.value)}
								inputMode="numeric"
								autoComplete="one-time-code"
								pattern="\s*[0-9]{6}\s*"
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
