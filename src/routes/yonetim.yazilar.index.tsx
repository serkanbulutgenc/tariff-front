import { createFileRoute, Link } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { Button, buttonVariants } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { formatDate } from "#/lib/mock/format";
import { actions, useMock } from "#/lib/mock/store";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/yonetim/yazilar/")({
	component: AdminPosts,
});

function AdminPosts() {
	const { posts } = useMock();
	const t = messages.admin.posts;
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
			{posts.length === 0 ? (
				<p>{t.empty}</p>
			) : (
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
							{posts.map((post) => (
								<tr key={post.id} className="border-b border-border">
									<th scope="row" className="py-2 pr-3 font-semibold">
										{post.title}
									</th>
									<td className="py-2 pr-3">
										<span
											className={cn(
												"rounded-sm border px-1.5 py-0.5 text-xs font-bold",
												post.status === "published"
													? "border-primary text-primary"
													: "border-input text-muted-foreground",
											)}
										>
											{post.status === "published" ? t.published : t.draft}
										</span>
									</td>
									<td className="py-2 pr-3 whitespace-nowrap">
										{formatDate(post.publishedAt)}
									</td>
									<td className="flex flex-wrap justify-end gap-2 py-2">
										<Link
											to="/yonetim/yazilar/$id"
											params={{ id: post.id }}
											className="inline-flex h-8 items-center rounded-md border border-input px-3 font-semibold hover:bg-accent"
										>
											{t.edit}
										</Link>
										<Button
											variant="outline"
											size="sm"
											onClick={() =>
												actions.setPostStatus(
													post.id,
													post.status === "published" ? "draft" : "published",
												)
											}
										>
											{post.status === "published" ? t.unpublish : t.publish}
										</Button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</Sheet>
	);
}
