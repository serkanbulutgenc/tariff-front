import type { AnyFieldApi } from "@tanstack/react-form";
import type { ComponentProps, FormEvent, ReactNode } from "react";
import { useId } from "react";
import { Field } from "#/components/box";
import { Input } from "#/components/ui/input";

/** The first thing wrong with a field, once the visitor has been at it. */
function shownError(field: AnyFieldApi): string | undefined {
	const { isTouched, errors } = field.state.meta;
	if (!isTouched) return undefined;
	for (const error of errors) {
		if (typeof error === "string") return error;
		if (error && typeof error === "object" && "message" in error) {
			return String(error.message);
		}
	}
	return undefined;
}

/**
 * A form cell wired to a TanStack Form field: its own error, in the page's
 * words, under the cell. The browser's validation bubbles are off (`noValidate`
 * on the form), so these are the only messages.
 */
export function TextField({
	field,
	label,
	hint,
	...input
}: {
	field: AnyFieldApi;
	label: ReactNode;
	hint?: ReactNode;
} & Omit<
	ComponentProps<typeof Input>,
	"id" | "name" | "value" | "onChange" | "onBlur" | "required"
>) {
	const id = useId();
	const error = shownError(field);
	const describedBy =
		[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") ||
		undefined;

	return (
		<div>
			<Field label={label} htmlFor={id}>
				<Input
					{...input}
					id={id}
					name={field.name}
					value={field.state.value}
					onBlur={field.handleBlur}
					onChange={(event) => field.handleChange(event.target.value)}
					aria-invalid={error ? true : undefined}
					aria-describedby={describedBy}
				/>
			</Field>
			{hint && (
				<p id={`${id}-hint`} className="mt-1 text-sm text-muted-foreground">
					{hint}
				</p>
			)}
			{error && (
				<p
					id={`${id}-error`}
					role="alert"
					className="mt-1 text-sm font-medium text-destructive"
				>
					{error}
				</p>
			)}
		</div>
	);
}

/** Props that make a form submit through TanStack Form and nothing else. */
export function formProps(form: { handleSubmit: () => unknown }) {
	return {
		method: "post" as const,
		noValidate: true,
		onSubmit: (event: FormEvent<HTMLFormElement>) => {
			event.preventDefault();
			event.stopPropagation();
			form.handleSubmit();
		},
	};
}
