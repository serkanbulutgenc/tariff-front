import { Link } from "@tanstack/react-router";
import { messages } from "#/lib/messages";

export function SiteFooter() {
	// The one source of the footer's disclaimer. The spec serves this text from
	// the `meta` endpoint: switch here once it exists.
	const disclaimer = messages.footer.disclaimer;

	return (
		<footer className="mt-8 border-t text-sm text-muted-foreground">
			<p className="mx-auto max-w-3xl px-4 py-6 sm:px-8">
				{disclaimer}{" "}
				<Link to="/hakkinda" className="underline">
					{messages.footer.aboutLink}
				</Link>
			</p>
		</footer>
	);
}
