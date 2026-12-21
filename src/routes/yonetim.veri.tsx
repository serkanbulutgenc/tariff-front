import { createFileRoute } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { formatDate } from "#/lib/mock/format";
import { seedEditions } from "#/lib/mock/seed";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/yonetim/veri")({ component: Data });

const number = new Intl.NumberFormat("tr-TR");

function Data() {
	const t = messages.admin.data;
	return (
		<Sheet id="editions" label={messages.admin.tabs.data} copy="green">
			<p className="max-w-[65ch] text-sm">{t.note}</p>
			<div className="mt-4 overflow-x-auto">
				<table className="w-full min-w-[36rem] text-left text-sm">
					<thead>
						<tr className="border-b border-input">
							<th scope="col" className="py-2 pr-3">
								{t.year}
							</th>
							<th scope="col" className="py-2 pr-3">
								{t.status}
							</th>
							<th scope="col" className="py-2 pr-3">
								{t.imported}
							</th>
							<th scope="col" className="py-2 pr-3 text-right">
								{t.nodes}
							</th>
							<th scope="col" className="py-2 pr-3 text-right">
								{t.rates}
							</th>
							<th scope="col" className="py-2" />
						</tr>
					</thead>
					<tbody>
						{seedEditions.map((edition) => (
							<tr key={edition.year} className="border-b border-border">
								<th scope="row" className="py-2 pr-3 font-mono text-base">
									{edition.year}
								</th>
								<td className="py-2 pr-3">
									<span
										className={cn(
											"rounded-sm border px-1.5 py-0.5 text-xs font-bold",
											edition.status === "current"
												? "border-primary text-primary"
												: "border-input text-muted-foreground",
										)}
									>
										{t[edition.status]}
									</span>
								</td>
								<td className="py-2 pr-3 whitespace-nowrap">
									{formatDate(edition.importedAt)}
								</td>
								<td className="py-2 pr-3 text-right font-mono tab-nums">
									{number.format(edition.nodeCount)}
								</td>
								<td className="py-2 pr-3 text-right font-mono tab-nums">
									{number.format(edition.rateCount)}
								</td>
								<td className="py-2 text-right">
									{edition.status === "draft" && (
										<>
											<Button
												variant="outline"
												size="sm"
												disabled
												aria-describedby={`why-${edition.year}`}
											>
												{messages.admin.posts.publish}
											</Button>
											<p
												id={`why-${edition.year}`}
												className="mt-1 text-xs text-muted-foreground"
											>
												{t.publishDisabled}
											</p>
										</>
									)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</Sheet>
	);
}
