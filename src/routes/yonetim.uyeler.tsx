import { createFileRoute } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, Sheet } from "#/components/box";
import { Pager } from "#/components/record-list";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { useUyeActions, useUyeler } from "#/lib/api/admin-queries";
import { formatDate } from "#/lib/format";
import { messages } from "#/lib/messages";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/yonetim/uyeler")({ component: Members });

const t = messages.admin.users;

function Members() {
	const id = useId();
	const [q, setQ] = useState("");
	const [page, setPage] = useState(1);
	const { data, isError, isPending } = useUyeler(q, page);
	const { disable, enable } = useUyeActions();

	return (
		<Sheet id={`${id}-h`} label={messages.admin.tabs.users}>
			<form
				className="mb-4 flex max-w-lg flex-wrap items-end gap-3"
				onSubmit={(event) => {
					event.preventDefault();
					setPage(1);
					setQ(String(new FormData(event.currentTarget).get("q") ?? "").trim());
				}}
			>
				<div className="min-w-[14rem] flex-1">
					<Field label={t.search} htmlFor={`${id}-q`}>
						<Input id={`${id}-q`} name="q" type="search" defaultValue={q} />
					</Field>
				</div>
				<Button type="submit">{t.searchSubmit}</Button>
			</form>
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
										{t.email}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t.status}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t.joined}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t.lastLogin}
									</th>
									<th scope="col" className="py-2">
										<span className="sr-only">
											{messages.admin.posts.actions}
										</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{data.results.map((uye) => {
									const active = uye.status === "active";
									return (
										<tr key={uye.id} className="border-b border-border">
											<th
												scope="row"
												className="py-2 pr-3 font-mono text-xs font-normal"
											>
												{uye.email}
											</th>
											<td className="py-2 pr-3">
												<span
													className={cn(
														"rounded-sm border px-1.5 py-0.5 text-xs font-bold",
														active
															? "border-primary text-primary"
															: "border-destructive text-destructive",
													)}
												>
													{active ? t.active : t.disabled}
												</span>
											</td>
											<td className="py-2 pr-3 whitespace-nowrap">
												{formatDate(uye.joined_at)}
											</td>
											<td className="py-2 pr-3 whitespace-nowrap">
												{uye.last_login ? formatDate(uye.last_login) : t.never}
											</td>
											<td className="py-2 text-right">
												<Button
													variant="outline"
													size="sm"
													disabled={disable.isPending || enable.isPending}
													onClick={() =>
														(active ? disable : enable).mutate(uye.id)
													}
												>
													{active ? t.disable : t.enable}
												</Button>
											</td>
										</tr>
									);
								})}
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
