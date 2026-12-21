import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useId } from "react";
import { labelClass, Sheet, Stamp, selectClass } from "#/components/box";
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
import { actions, useMock } from "#/lib/mock/store";
import { formatPercent, type Rate } from "#/lib/rates";

const text = messages.calculator;

// Native, so that the form also works before hydration.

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
		<div id="hesap" className="scroll-mt-4">
			<Sheet id={`${id}-heading`} label={text.heading} copy="green">
				{offered.length === 0 ? (
					<p>{text.notCalculable}</p>
				) : (
					<form
						// A new state in the URL replaces what was typed.
						key={JSON.stringify([code, search])}
						method="get"
						action={`/tarife/${code}#hesap`}
						className="grid gap-4 sm:grid-cols-2"
					>
						<div>
							<label htmlFor={`${id}-group`} className={labelClass}>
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
							<label htmlFor={`${id}-cif`} className={labelClass}>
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
							<label htmlFor={`${id}-kdv`} className={labelClass}>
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
							<label htmlFor={`${id}-igv`} className={labelClass}>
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
			</Sheet>
		</div>
	);
}

/** A signed-in visitor's calculation goes to their history. */
function useRecordHistory(request: CalculationInput, ok: boolean) {
	const { session } = useMock();
	const signedIn = session !== null;
	const { code, group, cif, kdv_rate: kdv, igv_rate: igv } = request;
	useEffect(() => {
		if (signedIn && ok) actions.addHistory({ code, group, cif, kdv, igv });
	}, [signedIn, ok, code, group, cif, kdv, igv]);
}

function Result({ request }: { request: CalculationInput }) {
	const { data } = useSuspenseQuery(calculationQuery(request));
	useRecordHistory(request, !("invalid" in data) && data.result.calculable);

	if ("invalid" in data) {
		return (
			<p className="mt-4 font-semibold text-destructive" role="alert">
				{data.invalid}
			</p>
		);
	}
	const { calculable, edition, disclaimer, lines, warnings, raw } = data.result;

	return (
		<section
			className="mt-6 border-t border-border pt-5"
			aria-label={text.result}
		>
			<div className="mb-3">
				<Stamp />
			</div>
			{calculable ? (
				<>
					<div className="overflow-x-auto">
						<table className="w-full min-w-[30rem] text-left text-sm wrap-anywhere">
							<thead>
								<tr className="border-b border-input">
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
									<tr key={key} className="border-b border-border align-top">
										<th scope="row" className="py-2 pr-2 font-normal">
											{label}
										</th>
										<td className="py-2 pr-2 font-mono tab-nums">
											{rate === null
												? messages.rates.none
												: formatPercent(rate)}
										</td>
										<td className="py-2 pr-2 text-right font-mono font-bold tab-nums">
											{amount === null
												? messages.rates.none
												: formatAmount(amount)}
										</td>
										<td className="py-2">{text.sources[source]}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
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
			<p
				role="note"
				className="mt-2 rounded-md border border-border bg-copy-pink p-3 text-sm"
			>
				{disclaimer}
			</p>
		</section>
	);
}
