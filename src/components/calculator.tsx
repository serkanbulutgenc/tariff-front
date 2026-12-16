import { useSuspenseQuery } from "@tanstack/react-query";
import { useId } from "react";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { calculationQuery } from "#/lib/api/queries";
import type { components } from "#/lib/api/schema.gen";
import {
	type CalculationInput,
	type CalculatorSearch,
	calculableGroups,
	calculationRequest,
	formatAmount,
	MAX_VALUE_LENGTH,
	selectedGroup,
} from "#/lib/calculator";
import { messages } from "#/lib/messages";
import { formatPercent, type Rate } from "#/lib/rates";

const text = messages.calculator;

// Native, so that the form also works before hydration.
const selectClass =
	"h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

/**
 * The sample tax calculation of a GTİP. A plain GET form to the page itself:
 * the URL holds its state, so a result can be shared.
 */
export function Calculator({
	code,
	rates,
	meta,
	search,
}: {
	code: string;
	rates: Rate[];
	meta: components["schemas"]["Meta"];
	search: CalculatorSearch;
}) {
	const id = useId();
	const offered = calculableGroups(rates);
	const request =
		offered.length > 0
			? calculationRequest(code, search, {
					group: selectedGroup(offered, undefined),
					kdvRate: meta.default_kdv_rate,
				})
			: null;

	return (
		<section id="hesap" className="mt-8" aria-labelledby={`${id}-heading`}>
			<h2 id={`${id}-heading`} className="text-xl font-bold">
				{text.heading}
			</h2>
			{offered.length === 0 ? (
				<p className="mt-2">{text.notCalculable}</p>
			) : (
				<form
					// A new state in the URL replaces what was typed.
					key={JSON.stringify([code, search])}
					method="get"
					action={`/tarife/${code}#hesap`}
					className="mt-4 grid gap-4 sm:grid-cols-2"
				>
					<div>
						<label htmlFor={`${id}-group`} className="font-semibold">
							{text.group}
						</label>
						<select
							id={`${id}-group`}
							name="grup"
							className={selectClass}
							defaultValue={selectedGroup(offered, search.grup)}
						>
							{offered.map((group) => (
								<option key={group.code} value={group.code}>
									{group.name}
								</option>
							))}
						</select>
					</div>
					<div>
						<label htmlFor={`${id}-cif`} className="font-semibold">
							{text.cif}
						</label>
						<Input
							id={`${id}-cif`}
							name="cif"
							inputMode="decimal"
							required
							maxLength={MAX_VALUE_LENGTH}
							defaultValue={search.cif}
						/>
					</div>
					<div>
						<label htmlFor={`${id}-kdv`} className="font-semibold">
							{text.kdvRate}
						</label>
						<select
							id={`${id}-kdv`}
							name="kdv"
							className={selectClass}
							defaultValue={
								meta.kdv_rates.includes(search.kdv ?? "")
									? search.kdv
									: meta.default_kdv_rate
							}
						>
							{meta.kdv_rates.map((rate) => (
								<option key={rate} value={rate}>
									{formatPercent(rate)}
								</option>
							))}
						</select>
					</div>
					<div>
						<label htmlFor={`${id}-igv`} className="font-semibold">
							{text.igvRate}
						</label>
						<Input
							id={`${id}-igv`}
							name="igv"
							inputMode="decimal"
							maxLength={MAX_VALUE_LENGTH}
							defaultValue={search.igv}
						/>
					</div>
					<div className="sm:col-span-2">
						<Button type="submit">{text.submit}</Button>
					</div>
				</form>
			)}
			{request && <Result request={request} />}
		</section>
	);
}

function Result({ request }: { request: CalculationInput }) {
	const { data } = useSuspenseQuery(calculationQuery(request));

	if ("invalid" in data) {
		return (
			<p className="mt-4 font-semibold text-destructive" role="alert">
				{data.invalid}
			</p>
		);
	}
	const { calculable, edition, disclaimer, lines, warnings, raw } = data.result;

	return (
		<section className="mt-6" aria-label={text.result}>
			{calculable ? (
				<>
					<table className="w-full text-left text-sm wrap-anywhere">
						<thead>
							<tr className="border-b">
								<th scope="col" className="py-2 pr-2">
									{text.line}
								</th>
								<th scope="col" className="py-2 pr-2">
									{text.rate}
								</th>
								<th scope="col" className="py-2 pr-2 text-right">
									{text.amount}
								</th>
								<th scope="col" className="py-2">
									{text.source}
								</th>
							</tr>
						</thead>
						<tbody>
							{lines.map(({ key, label, rate, amount, source }) => (
								<tr key={key} className="border-b align-top">
									<th scope="row" className="py-2 pr-2 font-normal">
										{label}
									</th>
									<td className="py-2 pr-2">
										{rate === null ? messages.rates.none : formatPercent(rate)}
									</td>
									<td className="py-2 pr-2 text-right tabular-nums">
										{amount === null
											? messages.rates.none
											: formatAmount(amount)}
									</td>
									<td className="py-2">{text.sources[source]}</td>
								</tr>
							))}
						</tbody>
					</table>
					<ul
						className="mt-4 list-disc space-y-1 pl-5 text-sm"
						aria-label={text.warnings}
					>
						{warnings.map((warning) => (
							<li key={warning}>{warning}</li>
						))}
					</ul>
				</>
			) : (
				<p>
					{text.notCalculable} {raw}
				</p>
			)}
			<p className="mt-4 text-sm">
				{edition} {text.calculatedWith}
			</p>
			<p role="note" className="mt-2 rounded-md border p-3 text-sm">
				{disclaimer}
			</p>
		</section>
	);
}
