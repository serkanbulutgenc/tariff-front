import { createFileRoute, Link } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { messages } from "#/lib/messages";
import { formatDate } from "#/lib/mock/format";
import { seedEditions } from "#/lib/mock/seed";
import { useMock } from "#/lib/mock/store";

export const Route = createFileRoute("/yonetim/")({ component: Overview });

function Overview() {
	const { posts, users } = useMock();
	const t = messages.admin.overview;
	const published = posts.filter((p) => p.status === "published").length;
	const drafts = posts.length - published;
	const disabled = users.filter((u) => u.status === "disabled").length;
	const current = seedEditions.find((e) => e.status === "current");
	const rows: [string, string | number][] = [
		[t.published, published],
		[t.drafts, drafts],
		[t.users, users.length],
		[t.edition, current?.year ?? "—"],
	];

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
			</Sheet>
			<Sheet id="attention" label={t.attention} copy="pink">
				<ul className="space-y-3">
					<li>
						<Link to="/yonetim/veri" className="underline">
							{t.draftEdition}
						</Link>
					</li>
					{drafts > 0 && (
						<li>
							<Link to="/yonetim/yazilar" className="underline">
								{drafts} {t.drafts.toLowerCase()}
							</Link>
						</li>
					)}
					{disabled > 0 && (
						<li>
							<Link to="/yonetim/kullanicilar" className="underline">
								{disabled} {t.disabledUsers}
							</Link>
						</li>
					)}
				</ul>
			</Sheet>
			<Sheet
				id="recent"
				label={t.recentPosts}
				copy="green"
				className="xl:col-span-2"
			>
				<ul className="divide-y divide-border">
					{[...posts]
						.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
						.slice(0, 5)
						.map((post) => (
							<li
								key={post.id}
								className="flex flex-wrap justify-between gap-2 py-2"
							>
								<Link
									to="/yonetim/yazilar/$id"
									params={{ id: post.id }}
									className="font-semibold underline"
								>
									{post.title}
								</Link>
								<span className="text-sm text-muted-foreground">
									{post.status === "draft"
										? messages.admin.posts.draft
										: messages.admin.posts.published}{" "}
									· {formatDate(post.publishedAt)}
								</span>
							</li>
						))}
				</ul>
			</Sheet>
		</div>
	);
}
