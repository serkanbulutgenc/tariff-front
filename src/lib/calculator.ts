/** The pure logic of the tax calculator and its URL. */

import type { components } from "./api/schema.gen";
import { GENERAL_GROUP, type Rate } from "./rates";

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

/** What to ask the API, or null while there is nothing to calculate. */
export function calculationRequest(
	code: string,
	search: CalculatorSearch,
	defaults: { group: string; kdvRate: string },
): CalculationInput | null {
	if (search.cif === undefined) return null;
	return {
		code,
		group: search.grup || defaults.group,
		cif: decimalText(search.cif),
		kdv_rate: search.kdv || defaults.kdvRate,
		igv_rate: search.igv?.trim().replace(",", ".") || "0",
	};
}
