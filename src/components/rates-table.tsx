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
		<section className="mt-8" aria-labelledby="rates-heading">
			<h2 id="rates-heading" className="text-xl font-bold">
				{messages.rates.heading}
			</h2>
			<p role="note" className="mt-2 rounded-md border p-3 text-sm">
				{disclaimer}
			</p>
			<table
				className="mt-4 w-full text-left wrap-anywhere"
				aria-labelledby="rates-heading"
			>
				<thead>
					<tr className="border-b">
						<th scope="col" className="py-2 pr-4">
							{messages.rates.group}
						</th>
						<th scope="col" className="py-2 pr-4">
							{messages.rates.rate}
						</th>
						{emy && (
							<th scope="col" className="py-2">
								{messages.rates.emy}
							</th>
						)}
					</tr>
				</thead>
				<tbody>
					{rates.map(({ group, calculable, rate, raw, emy_rate }) => (
						<tr key={group.code} className="border-b align-top">
							<th scope="row" className="py-2 pr-4 font-normal">
								<span className="font-semibold">{group.name}</span>
								{group.description && (
									<span className="block text-sm text-muted-foreground">
										{group.description}
									</span>
								)}
							</th>
							<td className="py-2 pr-4">
								{calculable && rate !== null ? (
									formatPercent(rate)
								) : (
									<>
										<span className="block text-sm text-muted-foreground">
											{messages.rates.notCalculable}
										</span>
										{raw}
									</>
								)}
							</td>
							{emy && (
								<td className="py-2">
									{emy_rate === null
										? messages.rates.none
										: formatPercent(emy_rate)}
								</td>
							)}
						</tr>
					))}
				</tbody>
			</table>
		</section>
	);
}
