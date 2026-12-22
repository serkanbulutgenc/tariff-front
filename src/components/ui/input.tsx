import type * as React from "react";
import { useState } from "react";
import { messages } from "#/lib/messages";
import { cn } from "#/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
	if (type === "file") return <FileInput className={className} {...props} />;

	return (
		<input
			type={type}
			data-slot="input"
			className={cn(
				"h-10 w-full min-w-0 rounded-md border border-input bg-card px-3 py-1 text-base transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
				"focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
				"aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
				className,
			)}
			{...props}
		/>
	);
}

/**
 * A file picker in the page's language. The browser's own control says "Choose
 * File" in the browser's language, so the real input lies invisibly over a
 * drawn one: clicks, focus and the label all still reach it.
 */
function FileInput({
	className,
	onChange,
	disabled,
	...props
}: Omit<React.ComponentProps<"input">, "type">) {
	const [name, setName] = useState<string | null>(null);

	return (
		<div
			data-slot="input"
			className={cn(
				"relative flex min-h-10 w-full min-w-0 items-center gap-3 rounded-md border border-input bg-card px-2 py-1 text-sm focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
				disabled && "pointer-events-none opacity-50",
				className,
			)}
		>
			<input
				{...props}
				type="file"
				disabled={disabled}
				className="absolute inset-0 size-full cursor-pointer opacity-0"
				onChange={(event) => {
					const input = event.currentTarget;
					onChange?.(event);
					// Read after the handler, which may clear the input.
					setName(input.files?.[0]?.name ?? null);
				}}
			/>
			<span
				aria-hidden="true"
				className="shrink-0 rounded-md border border-input bg-secondary px-3 py-1 font-semibold"
			>
				{messages.files.choose}
			</span>
			<span
				aria-hidden="true"
				className={cn(
					"min-w-0 truncate",
					name === null && "text-muted-foreground",
				)}
			>
				{name ?? messages.files.none}
			</span>
		</div>
	);
}

export { Input };
