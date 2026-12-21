import { Link } from "@tanstack/react-router";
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
		<ul className="space-y-4" aria-label={label}>
			{items.map((item) => (
				<li key={item.slug}>
					<h3 className="font-semibold">
						<Link
							to="/yazilar/$slug"
							params={{ slug: item.slug }}
							className="underline underline-offset-2"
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
		<section className="mt-8" aria-labelledby="yazilar-bolumu">
			<h2 id="yazilar-bolumu" className="text-lg font-semibold">
				{heading}
			</h2>
			<div className="mt-3">
				<YaziList items={items} label={heading} />
			</div>
			{showAll && (
				<p className="mt-4">
					<Link to="/yazilar" className="underline">
						{messages.yazilar.all}
					</Link>
				</p>
			)}
		</section>
	);
}
