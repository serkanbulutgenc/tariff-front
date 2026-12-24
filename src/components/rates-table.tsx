import { Sheet, Stamp } from "#/components/box";
import { messages } from "#/lib/messages";
import { formatPercent, hasEmy, type Rate } from "#/lib/rates";

/**
 * A GTİP's duty rate per origin group, under the "not binding" warning. A rate
 * that cannot be calculated shows the source text instead of a number.
 */
export function RatesTable({
	rates,
	disclaimer,
}: {
	rates: Rate[];
	disclaimer: string;
}) {
	const emy = hasEmy(rates);

	return (
		<Sheet
			id="rates-heading"
			label={messages.rates.heading}
			copy="blue"
			aside={<Stamp />}
		>
			<p
				role="note"
				className="rounded-md border border-border bg-copy-pink p-3 text-sm"
			>
				{disclaimer}
			</p>
			<div className="mt-4 overflow-x-auto">
				<table
					className="w-full text-left wrap-anywhere"
					aria-labelledby="rates-heading"
				>
					<thead className="table-head">
						<tr className="border-b border-input">
							<th scope="col" className="py-2 pr-4">
								{messages.rates.group}
							</th>
							<th
								scope="col"
								className="py-2 pr-4 text-right whitespace-nowrap"
							>
								{messages.rates.rate}
							</th>
							{emy && (
								<th
									scope="col"
									className="hidden py-2 text-right md:table-cell"
								>
									{messages.rates.emy}
								</th>
							)}
						</tr>
					</thead>
					<tbody>
						{rates.map(({ group, calculable, rate, raw, emy_rate }) => (
							<tr key={group.code} className="border-b border-border align-top">
								<th scope="row" className="py-2 pr-4 font-normal">
									<span className="font-semibold">{group.name}</span>
									{group.description && (
										<span className="block text-sm text-pretty text-muted-foreground">
											{group.description}
										</span>
									)}
								</th>
								<td className="py-2 pr-4 text-right font-mono font-bold whitespace-nowrap tab-nums">
									{calculable && rate !== null ? (
										formatPercent(rate)
									) : (
										<span className="block text-left font-sans font-normal whitespace-normal md:ml-auto md:max-w-xs md:text-right">
											<span className="block text-sm text-muted-foreground">
												{messages.rates.notCalculable}
											</span>
											{raw}
										</span>
									)}
									{emy_rate !== null && (
										<span className="mt-1 block font-sans text-xs font-normal text-muted-foreground md:hidden">
											{messages.rates.emy}: {formatPercent(emy_rate)}
										</span>
									)}
								</td>
								{emy && (
									<td className="hidden py-2 text-right font-mono tab-nums md:table-cell">
										{emy_rate === null
											? messages.rates.none
											: formatPercent(emy_rate)}
									</td>
								)}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</Sheet>
	);
}
