import { Link } from "@tanstack/react-router";
import { messages } from "#/lib/messages";
import { parseTheme, type Theme } from "#/lib/theme";
import { chooseTheme } from "#/lib/theme-store";

export function SiteHeader({ theme }: { theme: Theme | null }) {
	return (
		<header className="border-b">
			<div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
				<Link to="/" className="font-semibold">
					{messages.app.title}
				</Link>
				<label className="flex items-center gap-2 text-sm">
					{messages.theme.label}
					<select
						className="h-9 rounded-md border border-input bg-background px-2"
						defaultValue={theme ?? "system"}
						onChange={(event) => chooseTheme(parseTheme(event.target.value))}
					>
						<option value="system">{messages.theme.system}</option>
						<option value="light">{messages.theme.light}</option>
						<option value="dark">{messages.theme.dark}</option>
					</select>
				</label>
			</div>
		</header>
	);
}
