import { Link } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { messages } from "#/lib/messages";
import { formatDate, type PublicYaziSummary } from "#/lib/public-yazi";

/** A list of Yazılar: the title, the date and the summary of each. */
export function YaziList({
	items,
	label,
}: {
	items: PublicYaziSummary[];
	label: string;
}) {
	return (
		<ul className="space-y-5" aria-label={label}>
			{items.map((item) => (
				<li key={item.slug}>
					<h3 className="font-semibold">
						<Link
							to="/yazilar/$slug"
							params={{ slug: item.slug }}
							className="underline decoration-input underline-offset-4 hover:decoration-current"
						>
							{item.title}
						</Link>
					</h3>
					<p className="text-sm text-muted-foreground">
						<time dateTime={item.published_at}>
							{formatDate(item.published_at)}
						</time>
					</p>
					{item.summary && <p className="mt-1 max-w-[70ch]">{item.summary}</p>}
				</li>
			))}
		</ul>
	);
}

/** On the home page and on the Kod pages: a few Yazılar and the way to all. */
export function YaziSection({
	heading,
	items,
	showAll = false,
}: {
	heading: string;
	items: PublicYaziSummary[];
	showAll?: boolean;
}) {
	if (items.length === 0) return null;
	return (
		<Sheet
			id="yazilar-bolumu"
			label={heading}
			copy="pink"
			aside={
				showAll && (
					<Link
						to="/yazilar"
						className="text-xs font-semibold normal-case underline"
					>
						{messages.yazilar.all}
					</Link>
				)
			}
		>
			<YaziList items={items} label={heading} />
		</Sheet>
	);
}
