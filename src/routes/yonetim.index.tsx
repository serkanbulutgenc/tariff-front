import { createFileRoute, Link } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import {
	useAdminYazilar,
	useTariffOverview,
	useUyeler,
} from "#/lib/api/admin-queries";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/yonetim/")({ component: Overview });

function Overview() {
	const yazilar = useAdminYazilar(1);
	const uyeler = useUyeler("", 1);
	const tarife = useTariffOverview();
	const t = messages.admin.overview;
	const current = tarife.data?.editions.find((e) => e.is_current);
	const unpublished =
		tarife.data?.editions.filter((e) => !e.published).length ?? 0;
	const needsWork =
		yazilar.data?.results.filter((y) => !y.published || y.has_changes).length ??
		0;
	const rows: [string, string | number][] = [
		[messages.admin.tabs.posts, yazilar.data?.count ?? "—"],
		[t.users, uyeler.data?.count ?? "—"],
		[t.edition, current?.year ?? "—"],
	];
	const failed = yazilar.isError || uyeler.isError || tarife.isError;

	return (
		<div className="grid gap-6 xl:grid-cols-2">
			<Sheet id="ledger" label={messages.admin.tabs.overview}>
				<dl className="divide-y divide-border">
					{rows.map(([label, value]) => (
						<div
							key={label}
							className="flex items-baseline justify-between gap-4 py-2"
						>
							<dt>{label}</dt>
							<dd className="font-mono text-lg font-bold tab-nums">{value}</dd>
						</div>
					))}
				</dl>
				{failed && (
					<p
						role="alert"
						className="mt-3 text-sm font-semibold text-destructive"
					>
						{messages.failed}
					</p>
				)}
			</Sheet>
			<Sheet id="attention" label={t.attention} copy="pink">
				<ul className="space-y-3">
					{unpublished > 0 && (
						<li>
							<Link to="/yonetim/veri" className="underline">
								{unpublished} {t.unpublishedEdition}
							</Link>
						</li>
					)}
					{needsWork > 0 && (
						<li>
							<Link to="/yonetim/yazilar" className="underline">
								{needsWork} {t.drafts.toLowerCase()}
							</Link>
						</li>
					)}
					{unpublished === 0 && needsWork === 0 && <li>{t.none}</li>}
				</ul>
			</Sheet>
		</div>
	);
}
