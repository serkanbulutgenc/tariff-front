import { useSuspenseQuery } from "@tanstack/react-query";
import { Suspense, useId } from "react";
import { Field, Sheet, Stamp } from "#/components/box";
import { CountryFlag } from "#/components/country-flag";
import type { Membership } from "#/components/rates-table";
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
	groupPlan,
	MAX_VALUE_LENGTH,
} from "#/lib/calculator";
import { messages } from "#/lib/messages";
import { formatPercent, GENERAL_GROUP, type Rate } from "#/lib/rates";
import { type Country, highlightedGroups } from "#/lib/ulke";

const text = messages.calculator;

/**
 * The sample tax calculation of a GTİP. A plain GET form to the page itself:
 * the URL holds its state, so a result can be shared.
 */
export function Calculator({
	code,
	rates,
	meta,
	search,
	membership,
	country,
}: {
	code: string;
	rates: Rate[];
	meta: components["schemas"]["Meta"];
	search: CalculatorSearch;
	/** With it the visitor picks an Ülke, and the group follows. */
	membership?: Membership;
	/** The page's `?ulke=`: kept through a submit while the list is missing. */
	country?: string;
}) {
	const id = useId();
	const calculable = calculableGroups(rates).length > 0;
	const chosen = membership?.chosen;
	const ulke = membership ? chosen?.code : country;
	const plan = groupPlan(rates, {
		membership: membership !== undefined,
		country: chosen?.code,
		asked: search.grup,
	});
	const request = calculable
		? calculationRequest(code, search, {
				group: plan.requestGroup,
				kdvRate: meta.default_kdv_rate,
			})
		: null;

	return (
		<div id="hesap" className="scroll-mt-4">
			<Sheet id={`${id}-heading`} label={text.heading} copy="green">
				{calculable && membership && (
					<div className="mb-4">
						{membership.picker}
						<CountryInfo rates={rates} chosen={chosen} />
					</div>
				)}
				{!calculable ? (
					<p>{text.notCalculable}</p>
				) : (
					<form
						// A new state in the URL replaces what was typed. Not by the
						// Ülke or its group: changing those keeps the amounts.
						key={JSON.stringify([code, search.cif, search.kdv, search.igv])}
						method="get"
						action={`/tarife/${code}#hesap`}
						className="grid gap-4 sm:grid-cols-2"
					>
						{ulke && <input type="hidden" name="ulke" value={ulke} />}
						{plan.keep && <input type="hidden" name="grup" value={plan.keep} />}
						{plan.options.length > 0 ? (
							<Field label={text.group} htmlFor={`${id}-group`}>
								<select
									// Another Ülke or link starts the choice again.
									key={`${chosen?.code}|${search.grup}`}
									id={`${id}-group`}
									name="grup"
									required
									defaultValue={plan.group?.code ?? ""}
								>
									{!plan.group && <option value="">{text.chooseGroup}</option>}
									{plan.options.map((group) => (
										<option key={group.code} value={group.code}>
											{group.code === plan.alternative
												? `${group.name} ${text.generalOption}`
												: group.name}
										</option>
									))}
								</select>
							</Field>
						) : (
							(plan.blocked || plan.group) && (
								<p className="text-sm font-semibold sm:col-span-2">
									{plan.blocked ? (
										text.countryBlocked
									) : plan.group?.code === GENERAL_GROUP ? (
										text.usingGeneral
									) : (
										<>
											{text.usingGroup} {plan.group?.name}
										</>
									)}
								</p>
							)
						)}
						<Field label={text.cif} htmlFor={`${id}-cif`}>
							<Input
								id={`${id}-cif`}
								name="cif"
								inputMode="decimal"
								required
								maxLength={MAX_VALUE_LENGTH}
								defaultValue={search.cif}
							/>
						</Field>
						<Field label={text.kdvRate} htmlFor={`${id}-kdv`}>
							<select
								id={`${id}-kdv`}
								name="kdv"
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
						</Field>
						<Field label={text.igvRate} htmlFor={`${id}-igv`}>
							<Input
								id={`${id}-igv`}
								name="igv"
								inputMode="decimal"
								maxLength={MAX_VALUE_LENGTH}
								defaultValue={search.igv}
							/>
						</Field>
						<div className="sm:col-span-2">
							<Button type="submit" disabled={plan.blocked}>
								{text.submit}
							</Button>
						</div>
					</form>
				)}
				{request && (
					// Its own boundary: waiting must not take the form with it.
					<Suspense fallback={null}>
						<Result request={request} />
					</Suspense>
				)}
			</Sheet>
		</div>
	);
}

/** The chosen Ülke's groups on this GTİP. Not a promise of a rate. */
function CountryInfo({ rates, chosen }: { rates: Rate[]; chosen?: Country }) {
	const codes = chosen ? highlightedGroups(rates, chosen.code) : [];
	const rows = rates.filter((rate) => codes.includes(rate.group.code));
	const lead =
		rows.length === 0
			? messages.ulke.noGroup
			: rows.every((rate) => rate.group.code === GENERAL_GROUP)
				? messages.ulke.generalApplies
				: messages.ulke.found;

	return (
		// The live region stays, so that what appears in it is announced.
		<output className="block">
			{chosen && (
				<span className="mt-3 block rounded-md border border-border p-3 text-sm wrap-anywhere">
					<span className="block">
						<CountryFlag code={chosen.code} className="mr-1.5" />
						<strong>{chosen.name}</strong>, {lead}
					</span>
					{rows.map(({ group, calculable, rate, raw, emy_rate, members }) => {
						const note = members.find(
							(member) => member.country === chosen.code,
						)?.note;
						return (
							<span key={group.code} className="mt-2 block">
								<strong>{group.name}</strong>
								{": "}
								{calculable && rate !== null
									? formatPercent(rate)
									: `${messages.rates.notCalculable}. ${raw ?? ""}`}
								{emy_rate !== null &&
									` · ${messages.rates.emy}: ${formatPercent(emy_rate)}`}
								{note && (
									<span className="block">
										{messages.ulke.note}: {note}
									</span>
								)}
							</span>
						);
					})}
					<span className="mt-2 block text-muted-foreground">
						{messages.ulke.caveats}
					</span>
				</span>
			)}
		</output>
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
						<table className="w-full text-left text-sm wrap-anywhere">
							<thead className="table-head">
								<tr className="border-b border-input">
									<th scope="col" className="py-2 pr-2">
										{text.line}
									</th>
									<th scope="col" className="hidden py-2 pr-2 md:table-cell">
										{text.rate}
									</th>
									<th scope="col" className="py-2 pr-2 text-right">
										{text.amount}
									</th>
									<th scope="col" className="hidden py-2 md:table-cell">
										{text.source}
									</th>
								</tr>
							</thead>
							<tbody>
								{lines.map(({ key, label, rate, amount, source }) => (
									<tr key={key} className="border-b border-border align-top">
										<th scope="row" className="py-2 pr-2 font-normal">
											{label}
											<span className="mt-0.5 block text-xs text-muted-foreground md:hidden">
												{rate !== null && `${formatPercent(rate)} · `}
												{text.sources[source]}
											</span>
										</th>
										<td className="hidden py-2 pr-2 md:table-cell">
											{rate === null
												? messages.rates.none
												: formatPercent(rate)}
										</td>
										<td className="py-2 pr-2 text-right font-mono font-bold tab-nums">
											{amount === null
												? messages.rates.none
												: formatAmount(amount)}
										</td>
										<td className="hidden py-2 md:table-cell">
											{text.sources[source]}
										</td>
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
