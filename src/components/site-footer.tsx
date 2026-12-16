import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { metaQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";

export function SiteFooter() {
	// The wording is the API's. This runs in the document shell, on error pages
	// too, so it must not suspend or throw.
	const { data } = useQuery(metaQuery());
	const disclaimer = data?.disclaimer || messages.footer.disclaimerFallback;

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
