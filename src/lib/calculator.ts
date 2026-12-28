/** The pure logic of the tax calculator and its URL. */

import type { components } from "./api/schema.gen";
import { GENERAL_GROUP, type Rate } from "./rates";
import { highlightedGroups } from "./ulke";

export type CalculationInput = components["schemas"]["CalculationIn"];

/** `?grup=&cif=&kdv=&igv=`, as typed. */
export type CalculatorSearch = {
	grup?: string;
	cif?: string;
	kdv?: string;
	igv?: string;
};

export const CALCULATOR_PARAMS = ["grup", "cif", "kdv", "igv"] as const;

// Longer than any valid value; keeps a crafted URL out of the request.
export const MAX_VALUE_LENGTH = 30;

export function parseCalculatorSearch(
	search: Record<string, unknown>,
): CalculatorSearch {
	const parsed: CalculatorSearch = {};
	for (const key of CALCULATOR_PARAMS) {
		const value = search[key];
		if (value !== undefined) {
			parsed[key] = String(value).slice(0, MAX_VALUE_LENGTH);
		}
	}
	return parsed;
}

/**
 * A typed amount as the API's decimal text. Turkish writes "1.000,50": the
 * comma is the decimal mark and dots group thousands. A lone dot that cannot
 * group thousands is read as a decimal point. Anything else is left as it is,
 * for the API to reject.
 */
export function decimalText(typed: string): string {
	const text = typed.replace(/\s/g, "");
	if (/^\d{1,3}(\.\d{3})*,\d*$|^\d+,\d*$/.test(text)) {
		return text.replaceAll(".", "").replace(",", ".");
	}
	if (/^\d{1,3}(\.\d{3})+$/.test(text)) return text.replaceAll(".", "");
	return text;
}

/** The API's amount as Turkish money. Text, so that no digit is lost. */
export function formatAmount(amount: string): string {
	const [whole, fraction] = amount.split(".");
	const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ".");
	return `${grouped},${fraction} TL`;
}

/** The Menşe Groups a visitor may choose for a GTİP. */
export function calculableGroups(rates: Rate[]): Rate["group"][] {
	return rates.filter((rate) => rate.calculable).map((rate) => rate.group);
}

/** The group the form shows as selected. */
export function selectedGroup(
	offered: Rate["group"][],
	asked: string | undefined,
): string {
	const has = (code: string) => offered.some((group) => group.code === code);
	if (asked !== undefined && has(asked)) return asked;
	return has(GENERAL_GROUP) ? GENERAL_GROUP : (offered[0]?.code ?? "");
}

/** Which Menşe Grubu the form calculates with, and what it lets be chosen. */
export type GroupPlan = {
	/** The dropdown's entries; none, no dropdown. */
	options: Rate["group"][];
	/** The dropdown's "Diğer Ülkeler", offered beside the Ülke's own groups. */
	alternative?: string;
	/** The one in use; none until the visitor chooses, or at all. */
	group?: Rate["group"];
	/** What to ask the API for; it judges a `grup` typed into the address. */
	requestGroup?: string;
	/** A link's group, submitted again where no dropdown carries it. */
	keep?: string;
	/** Nothing can be calculated for the chosen Ülke. */
	blocked: boolean;
};

export function groupPlan(
	rates: Rate[],
	{
		membership,
		country,
		asked,
	}: {
		/** Whether an Ülke can be picked at all. */
		membership: boolean;
		/** The picked Ülke's code. */
		country?: string;
		/** `?grup=`, as typed. */
		asked?: string;
	},
): GroupPlan {
	const offered = calculableGroups(rates);
	const find = (code: string | undefined) =>
		offered.find((group) => group.code === code);

	if (country === undefined) {
		const fallback = selectedGroup(offered, undefined);
		const requestGroup = asked || fallback;
		if (!membership) {
			return {
				options: offered,
				group: find(selectedGroup(offered, asked)),
				requestGroup,
				blocked: false,
			};
		}
		return {
			options: [],
			group: find(requestGroup),
			requestGroup,
			keep: find(asked)?.code,
			blocked: false,
		};
	}

	// Every group of the Ülke, calculable or not; else "Diğer Ülkeler".
	const its = highlightedGroups(rates, country);
	const own = offered.filter((group) => its.includes(group.code));
	const general = its.includes(GENERAL_GROUP)
		? undefined
		: // Without a group of its own there is no alternative to one.
			rates.some((rate) =>
					rate.members.some((member) => member.country === country),
				)
			? find(GENERAL_GROUP)
			: undefined;
	const options = general ? [...own, general] : own;
	// The alternative is never chosen for the visitor.
	const group =
		options.find((option) => option.code === asked) ??
		(own.length === 1 ? own[0] : undefined);
	const choice = options.length > 1 || (own.length === 0 && general);

	return {
		options: choice ? options : [],
		alternative: general?.code,
		group,
		requestGroup: group?.code,
		blocked: options.length === 0,
	};
}

/** What to ask the API, or null while there is nothing to calculate. */
export function calculationRequest(
	code: string,
	search: CalculatorSearch,
	defaults: { group: string | undefined; kdvRate: string },
): CalculationInput | null {
	if (search.cif === undefined || !defaults.group) return null;
	return {
		code,
		group: defaults.group,
		cif: decimalText(search.cif),
		kdv_rate: search.kdv || defaults.kdvRate,
		igv_rate: search.igv?.trim().replace(",", ".") || "0",
	};
}
