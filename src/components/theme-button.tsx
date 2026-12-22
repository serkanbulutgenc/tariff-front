import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { messages } from "#/lib/messages";
import type { Theme } from "#/lib/theme";
import { chooseTheme } from "#/lib/theme-store";
import { cn } from "#/lib/utils";

const choices = [
	{ theme: null, label: messages.theme.system, Icon: Monitor },
	{ theme: "light", label: messages.theme.light, Icon: Sun },
	{ theme: "dark", label: messages.theme.dark, Icon: Moon },
] as const;

/** The theme as one icon button that opens its three choices. */
export function ThemeButton({
	theme: initial,
	showLabel = false,
	className,
}: {
	theme: Theme | null;
	/** Name the button in text, where there is room (the phone menu). */
	showLabel?: boolean;
	className?: string;
}) {
	const [theme, setTheme] = useState<Theme | null>(initial);
	const current =
		choices.find((choice) => choice.theme === theme) ?? choices[0];

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				className={cn(
					"flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-card text-sm font-semibold outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent",
					showLabel ? "px-3" : "w-9",
					className,
				)}
				aria-label={`${messages.theme.label}: ${current.label}`}
			>
				<current.Icon aria-hidden="true" className="size-[18px]" />
				{showLabel && <span>{messages.theme.label}</span>}
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-40">
				{choices.map(({ theme: value, label, Icon }) => (
					<DropdownMenuItem
						key={label}
						onSelect={() => {
							setTheme(value);
							chooseTheme(value);
						}}
					>
						<Icon aria-hidden="true" />
						{label}
						{value === theme && (
							<Check aria-hidden="true" className="ml-auto" />
						)}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
