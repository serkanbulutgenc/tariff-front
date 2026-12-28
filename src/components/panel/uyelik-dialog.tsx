import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { formProps, TextField } from "#/components/form-field";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "#/components/ui/alert-dialog";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { code, on } from "#/lib/validators";

const t = messages.tarife;

/**
 * Writing the Ülke membership into the Geçerli Sürüm asks for a fresh code of the
 * authenticator app; the server checks it.
 */
export function ApplyDialog({
	year,
	disabled,
	onApply,
}: {
	year: number;
	disabled: boolean;
	/** Rejects with what to tell. */
	onApply: (code: string) => Promise<void>;
}) {
	const [open, setOpen] = useState(false);
	const [refused, setRefused] = useState<string | null>(null);
	const form = useForm({
		defaultValues: { code: "" },
		onSubmit: async ({ value }) => {
			setRefused(null);
			try {
				await onApply(value.code.trim());
			} catch (error) {
				setRefused((error as Error).message);
				return;
			}
			setOpen(false);
			form.reset();
		},
	});

	return (
		<AlertDialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					form.reset();
					setRefused(null);
				}
			}}
		>
			<AlertDialogTrigger asChild>
				<Button type="button" disabled={disabled}>
					{t.importCurrent}
				</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogTitle>
					{t.importMembersTitle}: {year}
				</AlertDialogTitle>
				<AlertDialogDescription>
					{t.importMembersWarning}
				</AlertDialogDescription>
				<form {...formProps(form)} className="flex flex-col gap-3">
					<form.Field name="code" validators={on(code)}>
						{(field) => (
							<TextField
								field={field}
								label={t.authCode}
								hint={t.authCodeHint}
								inputMode="numeric"
								autoComplete="one-time-code"
							/>
						)}
					</form.Field>
					{refused && (
						<p role="alert" className="text-sm font-medium">
							{refused}
						</p>
					)}
					<AlertDialogFooter>
						<AlertDialogCancel>{messages.account.cancel}</AlertDialogCancel>
						<form.Subscribe selector={(state) => state.isSubmitting}>
							{(submitting) => (
								<Button type="submit" disabled={submitting}>
									{submitting ? t.confirming : t.confirmImport}
								</Button>
							)}
						</form.Subscribe>
					</AlertDialogFooter>
				</form>
			</AlertDialogContent>
		</AlertDialog>
	);
}
