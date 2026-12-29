import type { ReactNode } from "react";
import { Sheet, Stamp } from "#/components/box";
import { CountryFlag } from "#/components/country-flag";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "#/components/ui/accordion";
import { messages } from "#/lib/messages";
import { formatPercent, GENERAL_GROUP, hasEmy, type Rate } from "#/lib/rates";
import {
	byName,
	type Country,
	highlightedGroups,
	membersUnknown,
} from "#/lib/ulke";
import { cn } from "#/lib/utils";

/** The edition's Ülke membership, and the visitor's choice. */
export type Membership = {
	countries: Country[];
	chosen?: Country;
	picker: ReactNode;
};

/**
 * A GTİP's duty rate per origin group, under the "not binding" warning. A rate
 * that cannot be calculated shows the source text instead of a number.
 *
 * With `membership` the groups name their Ülke, and those of the chosen one are
 * highlighted.
 */
export function RatesTable({
	rates,
	disclaimer,
	membership,
}: {
	rates: Rate[];
	disclaimer: string;
	/** Omitted while the edition has none. */
	membership?: Membership;
}) {
	const emy = hasEmy(rates);
	const chosen = membership?.chosen;
	const highlighted = chosen ? highlightedGroups(rates, chosen.code) : [];
	const names = new Map(
		membership?.countries.map((country) => [country.code, country]),
	);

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
			{membership && (
				<div className="mt-4">
					{membership.picker}
					<ChoiceSummary
						chosen={chosen}
						groups={rates.filter((rate) =>
							highlighted.includes(rate.group.code),
						)}
					/>
				</div>
			)}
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
						{rates.map((row) => {
							const { group, calculable, rate, raw, emy_rate } = row;
							const marked = highlighted.includes(group.code);
							return (
								<tr
									key={group.code}
									className={cn(
										"border-b border-border align-top",
										marked && "bg-copy-blue",
									)}
								>
									<th
										scope="row"
										className={cn(
											"py-2 pr-4 font-normal",
											marked && "border-l-4 border-l-primary pl-2",
										)}
									>
										<span className="font-semibold">{group.name}</span>
										{marked && (
											<span className="mt-1 block text-xs font-bold">
												✓ {messages.ulke.highlighted}
											</span>
										)}
										{/* The member list replaces the description's own. */}
										{group.description &&
											!(membership && row.members.length > 0) && (
												<span className="block text-sm text-pretty text-muted-foreground">
													{group.description}
												</span>
											)}
										{membership && (
											<GroupMembers row={row} names={names} chosen={chosen} />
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
							);
						})}
					</tbody>
				</table>
			</div>
		</Sheet>
	);
}

/** What the choice means, said aloud when it changes. Not a promise of a rate. */
function ChoiceSummary({
	chosen,
	groups,
}: {
	chosen?: Country;
	groups: Rate[];
}) {
	// None: no group has the Ülke and there is no "Diğer Ülkeler" row. That one
	// is highlighted only when no group has the Ülke.
	const lead =
		groups.length === 0
			? messages.ulke.noGroup
			: groups.every((rate) => rate.group.code === GENERAL_GROUP)
				? messages.ulke.general
				: messages.ulke.found;

	return (
		// The live region stays, so that what appears in it is announced.
		<output className="block">
			{chosen && (
				<span className="mt-3 block rounded-md border border-border p-3 text-sm">
					<span className="block">
						<CountryFlag code={chosen.code} className="mr-1.5" />
						<strong>{chosen.name}</strong>, {lead}{" "}
						<strong>{groups.map((rate) => rate.group.name).join("; ")}</strong>
					</span>
					<span className="mt-2 block text-muted-foreground">
						{messages.ulke.caveats}
					</span>
				</span>
			)}
		</output>
	);
}

/**
 * A group's Ülke: a single one in sight, more of them on demand, with the chosen
 * one's note above the closed list.
 */
function GroupMembers({
	row,
	names,
	chosen,
}: {
	row: Rate;
	names: Map<string, Country>;
	chosen?: Country;
}) {
	if (membersUnknown(row)) {
		return (
			<span className="mt-1 block text-sm font-medium">
				{messages.ulke.membersUnknown}
			</span>
		);
	}
	if (row.members.length === 0) return null;

	const members = row.members
		.map((member) => ({
			code: member.country,
			name: names.get(member.country)?.name ?? member.country,
			note: member.note,
		}))
		.sort(byName);
	const only = members.length === 1 ? members[0] : undefined;
	if (only) {
		return (
			<div className="mt-1 text-sm">
				<Member member={only} chosen={chosen} />
			</div>
		);
	}

	const note = members.find((member) => member.code === chosen?.code)?.note;

	return (
		<>
			{note && (
				<span className="mt-1 block text-sm">
					{messages.ulke.note} ({chosen?.name}): {note}
				</span>
			)}
			<Accordion type="multiple">
				<AccordionItem value="members" className="border-b-0">
					<AccordionTrigger
						heading={false}
						className="flex-none justify-start gap-2 py-1 font-semibold"
					>
						<span>
							{messages.ulke.members} ({members.length})
							<span className="sr-only">: {row.group.name}</span>
						</span>
					</AccordionTrigger>
					{/* Closed, the names are still in the HTML. */}
					<AccordionContent
						forceMount
						className="pt-1 pb-1 [[data-state=closed]>&]:hidden"
					>
						<ul className="grid grid-cols-[repeat(auto-fill,minmax(min(10rem,100%),1fr))] gap-x-4 gap-y-1">
							{members.map((member) => (
								<li key={member.code}>
									<Member member={member} chosen={chosen} />
								</li>
							))}
						</ul>
					</AccordionContent>
				</AccordionItem>
			</Accordion>
		</>
	);
}

/** An Ülke of a group: flag, name and, under it, the note. */
function Member({
	member,
	chosen,
}: {
	member: { code: string; name: string; note: string | null };
	chosen?: Country;
}) {
	return (
		<span className="flex items-start gap-2">
			<CountryFlag code={member.code} className="mt-1" />
			<span
				className={cn("min-w-0", member.code === chosen?.code && "font-bold")}
			>
				{member.name}
				{member.note && (
					<span className="block font-normal text-muted-foreground">
						{member.note}
					</span>
				)}
			</span>
		</span>
	);
}
