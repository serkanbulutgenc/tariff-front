import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Stamp } from "#/components/box";
import { ThemeSelect } from "#/components/theme-select";
import { metaQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import type { Theme } from "#/lib/theme";

export function SiteFooter({ theme }: { theme: Theme | null }) {
	// The wording is the API's. This runs in the document shell, on error pages
	// too, so it must not suspend or throw.
	const { data } = useQuery(metaQuery());
	const disclaimer = data?.disclaimer || messages.footer.disclaimerFallback;

	return (
		<footer className="mt-12 border-t border-input bg-copy-pink text-sm">
			<div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-6 sm:px-8">
				<Stamp />
				<p className="max-w-[70ch] flex-1">
					{disclaimer}{" "}
					<Link to="/hakkinda" className="underline">
						{messages.footer.aboutLink}
					</Link>
				</p>
				<div className="sm:hidden">
					<ThemeSelect theme={theme} />
				</div>
			</div>
		</footer>
	);
}
