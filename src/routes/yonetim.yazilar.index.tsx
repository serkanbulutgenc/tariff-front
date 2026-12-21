import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Sheet } from "#/components/box";
import { Pager } from "#/components/record-list";
import { Button, buttonVariants } from "#/components/ui/button";
import { useAdminYazilar, useYaziActions } from "#/lib/api/admin-queries";
import { formatDate } from "#/lib/format";
import { messages } from "#/lib/messages";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/yonetim/yazilar/")({
	component: AdminPosts,
});

const t = messages.admin.posts;

function AdminPosts() {
	const [page, setPage] = useState(1);
	const { data, isError, isPending } = useAdminYazilar(page);
	const { unpublish } = useYaziActions();

	return (
		<Sheet
			id="admin-posts"
			label={messages.admin.tabs.posts}
			aside={
				<Link
					to="/yonetim/yazilar/yeni"
					className={cn(
						buttonVariants({ size: "sm" }),
						"normal-case tracking-normal",
					)}
				>
					{t.newPost}
				</Link>
			}
		>
			{isPending ? (
				<p>{messages.loading}</p>
			) : isError || !data ? (
				<p role="alert">{messages.failed}</p>
			) : data.results.length === 0 ? (
				<p>{t.empty}</p>
			) : (
				<>
					<div className="overflow-x-auto">
						<table className="w-full min-w-[40rem] text-left text-sm">
							<thead>
								<tr className="border-b border-input">
									<th scope="col" className="py-2 pr-3">
										{t.title}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t.status}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t.date}
									</th>
									<th scope="col" className="py-2">
										<span className="sr-only">{t.actions}</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{data.results.map((post) => (
									<tr key={post.id} className="border-b border-border">
										<th scope="row" className="py-2 pr-3 font-semibold">
											{post.title}
											{post.gazette_date && (
												<span className="block text-xs font-normal text-muted-foreground">
													{t.gazette}
												</span>
											)}
										</th>
										<td className="py-2 pr-3">
											<span
												className={cn(
													"rounded-sm border px-1.5 py-0.5 text-xs font-bold",
													post.published
														? "border-primary text-primary"
														: "border-input text-muted-foreground",
												)}
											>
												{post.published ? t.published : t.draft}
											</span>
											{post.published && post.has_changes && (
												<span className="ml-2 text-xs">{t.changed}</span>
											)}
										</td>
										<td className="py-2 pr-3 whitespace-nowrap">
											{formatDate(post.saved_at)}
										</td>
										<td className="flex flex-wrap justify-end gap-2 py-2">
											<Link
												to="/yonetim/yazilar/$id"
												params={{ id: String(post.id) }}
												className="inline-flex h-8 items-center rounded-md border border-input px-3 font-semibold hover:bg-accent"
											>
												{t.edit}
											</Link>
											{post.published && (
												<Button
													variant="outline"
													size="sm"
													disabled={unpublish.isPending}
													onClick={() => unpublish.mutate(post.id)}
												>
													{t.unpublish}
												</Button>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<Pager
						page={page}
						count={data.count}
						pageSize={data.page_size}
						onPage={setPage}
					/>
				</>
			)}
		</Sheet>
	);
}
