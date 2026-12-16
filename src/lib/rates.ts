import type { components } from "./api/schema.gen";

export type Rate = components["schemas"]["Rate"];

/** "Diğer Ülkeler": every edition has it. */
export const GENERAL_GROUP = "DU";

/** The API's decimal text as a Turkish percentage: "12.5" is "%12,5". */
export function formatPercent(value: string): string {
	return `%${value.replace(".", ",")}`;
}

/** Whether the table needs an EMY column at all. */
export function hasEmy(rates: Rate[]): boolean {
	return rates.some((rate) => rate.emy_rate !== null);
}
