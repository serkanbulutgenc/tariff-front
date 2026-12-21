import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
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
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { messages } from "#/lib/messages";
import { browserTarife, tarifeKey } from "#/lib/tarife";

const t = messages.tarife;

/**
 * Publishing a Taslak Sürüm, or making a published one Güncel again. The year is
 * typed and a fresh code of the authenticator app is asked for; the server
 * checks both, and the worker does the work.
 */
export function PublishDialog({
	year,
	rollback,
	disabled,
}: {
	year: number;
	rollback: boolean;
	disabled: boolean;
}) {
	const id = useId();
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const send = useMutation({
		mutationFn: (value: { typed: string; code: string }) =>
			browserTarife().publish({
				year,
				typedYear: value.typed,
				code: value.code,
			}),
		onSuccess: () => {
			setOpen(false);
			form.reset();
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});
	const form = useForm({
		defaultValues: { typed: "", code: "" },
		onSubmit: ({ value }) => send.mutate(value),
	});
	const label = rollback ? t.rollback : t.publish;

	return (
		<AlertDialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					form.reset();
					send.reset();
				}
			}}
		>
			<AlertDialogTrigger asChild>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={disabled}
					aria-label={`${label}: ${year}`}
				>
					{label}
				</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogTitle>
					{rollback ? t.rollbackTitle : t.publishTitle}: {year}
				</AlertDialogTitle>
				<AlertDialogDescription>
					{rollback ? t.rollbackWarning : t.publishWarning}
				</AlertDialogDescription>
				<form
					method="post"
					onSubmit={(event) => {
						event.preventDefault();
						form.handleSubmit();
					}}
					className="flex flex-col gap-3"
				>
					<form.Field
						name="typed"
						validators={{
							onSubmit: ({ value }) =>
								value.trim() === String(year) ? undefined : t.yearMismatch,
						}}
					>
						{(field) => (
							<div className="flex flex-col gap-1">
								<Label htmlFor={`${id}-year`}>
									{t.typeYear} ({year})
								</Label>
								<Input
									id={`${id}-year`}
									name="year"
									inputMode="numeric"
									autoComplete="off"
									aria-invalid={field.state.meta.errors.length > 0}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
								{field.state.meta.errors.length > 0 && (
									<p role="alert" className="text-sm font-medium">
										{field.state.meta.errors.join(" ")}
									</p>
								)}
							</div>
						)}
					</form.Field>
					<form.Field
						name="code"
						validators={{
							onSubmit: ({ value }) =>
								/^\d{6}$/.test(value.trim()) ? undefined : t.codeShape,
						}}
					>
						{(field) => (
							<div className="flex flex-col gap-1">
								<Label htmlFor={`${id}-code`}>{t.authCode}</Label>
								<Input
									id={`${id}-code`}
									name="code"
									inputMode="numeric"
									autoComplete="one-time-code"
									aria-describedby={`${id}-hint`}
									aria-invalid={field.state.meta.errors.length > 0}
									value={field.state.value}
									onBlur={field.handleBlur}
									onChange={(event) => field.handleChange(event.target.value)}
								/>
								<p id={`${id}-hint`} className="text-sm">
									{t.authCodeHint}
								</p>
								{field.state.meta.errors.length > 0 && (
									<p role="alert" className="text-sm font-medium">
										{field.state.meta.errors.join(" ")}
									</p>
								)}
							</div>
						)}
					</form.Field>
					{send.error && (
						<p role="alert" className="text-sm font-medium">
							{send.error.message}
						</p>
					)}
					<AlertDialogFooter>
						<AlertDialogCancel>{messages.account.cancel}</AlertDialogCancel>
						<Button type="submit" disabled={send.isPending}>
							{send.isPending
								? t.confirming
								: rollback
									? t.confirmRollback
									: t.confirmPublish}
						</Button>
					</AlertDialogFooter>
				</form>
			</AlertDialogContent>
		</AlertDialog>
	);
}
