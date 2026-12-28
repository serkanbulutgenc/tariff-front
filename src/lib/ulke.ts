/** The pure logic of the GTİP page's Ülke picker. */

import type { components } from "./api/schema.gen";
import { GENERAL_GROUP, type Rate } from "./rates";

export type Country = components["schemas"]["Country"];

/** `?ulke=MY`: the only place the visitor's choice is kept. */
export type UlkeSearch = { ulke?: string };

/** Goods of Türkiye are not imported into it: not offered. */
const HOME = "TR";

export function parseUlkeSearch(search: Record<string, unknown>): UlkeSearch {
	const code = String(search.ulke ?? "");
	// Not the Turkish upper case, which would turn "i" into "İ".
	return /^[a-z]{2}$/i.test(code) ? { ulke: code.toUpperCase() } : {};
}

const collator = new Intl.Collator("tr");

export function byName(a: Country, b: Country): number {
	return collator.compare(a.name, b.name);
}

/** What the picker lists, in Turkish alphabetical order. */
export function offeredCountries(countries: Country[]): Country[] {
	return countries.filter((country) => country.code !== HOME).sort(byName);
}

/** The Ülke of a code from the URL; none for one the picker does not offer. */
export function chosenCountry(
	countries: Country[],
	code: string | undefined,
): Country | undefined {
	if (code === HOME) return undefined;
	return countries.find((country) => country.code === code);
}

/**
 * The codes of the groups to highlight on one GTİP: every group with the Ülke,
 * never just the cheapest. If none of the GTİP's groups has it, "Diğer
 * Ülkeler", which has no member list.
 */
export function highlightedGroups(rates: Rate[], country: string): string[] {
	const has = rates.filter((rate) =>
		rate.members.some((member) => member.country === country),
	);
	const rows = has.length
		? has
		: rates.filter((rate) => rate.group.code === GENERAL_GROUP);
	return rows.map((rate) => rate.group.code);
}

/** A group that should name its Ülke and does not. */
export function membersUnknown(rate: Rate): boolean {
	return rate.group.code !== GENERAL_GROUP && rate.members.length === 0;
}

/** Without Turkish letters and accents: "cin" finds Çin, "IRAK" finds Irak. */
export function foldName(text: string): string {
	return text
		.toLocaleLowerCase("tr")
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.replaceAll("ı", "i");
}

/** cmdk's score: names that start with what is typed come first. */
export function countryScore(name: string, typed: string): number {
	const [folded, wanted] = [foldName(name), foldName(typed.trim())];
	if (folded.startsWith(wanted)) return 1;
	return folded.includes(wanted) ? 0.5 : 0;
}
