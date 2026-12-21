import { createFileRoute, Link } from "@tanstack/react-router";
import { Comb, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { formatDateTime } from "#/lib/mock/format";
import { actions, useMock } from "#/lib/mock/store";
import { formatPercent } from "#/lib/rates";

export const Route = createFileRoute("/profil/hesaplamalar")({
	component: History,
});

function History() {
	const { history } = useMock();
	const text = messages.profile;
	return (
		<Sheet
			id="history-heading"
			label={text.tabs.history}
			copy="green"
			aside={
				history.length > 0 && (
					<Button
						variant="outline"
						size="xs"
						onClick={() => actions.clearHistory()}
					>
						{text.historyClear}
					</Button>
				)
			}
		>
			{history.length === 0 ? (
				<p>{text.historyEmpty}</p>
			) : (
				<div className="overflow-x-auto">
					<table className="w-full min-w-[40rem] text-left text-sm">
						<thead>
							<tr className="border-b border-input">
								<th scope="col" className="py-2 pr-3">
									GTİP
								</th>
								<th scope="col" className="py-2 pr-3">
									{text.group}
								</th>
								<th scope="col" className="py-2 pr-3 text-right">
									{text.cif}
								</th>
								<th scope="col" className="py-2 pr-3 text-right">
									{text.kdv}
								</th>
								<th scope="col" className="py-2 pr-3 text-right">
									{text.igv}
								</th>
								<th scope="col" className="py-2 pr-3">
									{text.when}
								</th>
								<th scope="col" className="py-2">
									<span className="sr-only">
										{messages.admin.posts.actions}
									</span>
								</th>
							</tr>
						</thead>
						<tbody>
							{history.map((entry) => (
								<tr
									key={entry.id}
									className="border-b border-border align-middle"
								>
									<td className="py-2 pr-3">
										<Comb code={entry.code} className="text-xs" />
									</td>
									<td className="py-2 pr-3 font-mono">{entry.group}</td>
									<td className="py-2 pr-3 text-right font-mono tab-nums">
										{entry.cif}
									</td>
									<td className="py-2 pr-3 text-right font-mono tab-nums">
										{formatPercent(entry.kdv)}
									</td>
									<td className="py-2 pr-3 text-right font-mono tab-nums">
										{formatPercent(entry.igv)}
									</td>
									<td className="py-2 pr-3 whitespace-nowrap">
										{formatDateTime(entry.at)}
									</td>
									<td className="flex gap-2 py-2">
										<Link
											to="/tarife/$kod"
											params={{ kod: entry.code }}
											search={{
												grup: entry.group,
												cif: entry.cif,
												kdv: entry.kdv,
												igv: entry.igv,
											}}
											hash="hesap"
											className="inline-flex h-8 items-center rounded-md border border-input px-3 font-semibold hover:bg-accent"
										>
											{text.historyOpen}
										</Link>
										<Button
											variant="outline"
											size="sm"
											onClick={() => actions.deleteHistory(entry.id)}
										>
											{text.historyDelete}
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
