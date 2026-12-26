/**
 * The panel's side of /api/v1/yonetim/tarife/kalemler/: find an item and
 * correct its name, rates, Açıklama, Ölçü Birimi and Kanuni Vergi Haddi (ADR
 * 0005 and 0006). Call it in the browser only; the SSR server has no token.
 */
import { queryOptions } from "@tanstack/react-query";
import createClient from "openapi-fetch";
import type { components, paths } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";
import { codeName, titleCase } from "./titles";
import { parseTreeSearch, sectionKey, sectionNoOf } from "./tree";
import { formatDate } from "./yazi";

export type Item = components["schemas"]["ItemOut"];
export type ItemSummary = components["schemas"]["ItemSummary"];
export type ItemPage = components["schemas"]["ItemPage"];
export type ItemTree = components["schemas"]["ItemTree"];
export type TreeRow = components["schemas"]["TreeRow"];
type ItemBody = components["schemas"]["ItemIn"];
/** Only what changes: `rates` and `totp` are left out when there is none. */
export type ItemInput = Partial<ItemBody>;
export type RateInput = NonNullable<ItemBody["rates"]>[number];
export type RateRow = components["schemas"]["RateRow"];
export type CorrectionPage = components["schemas"]["CorrectionPage"];
export type Correction = components["schemas"]["CorrectionOut"];
export type Unit = components["schemas"]["Unit"];

/** A record, so that a unit the API gains or loses fails the typecheck. */
const UNIT_SET: Record<Unit, true> = {
	Adet: true,
	"100 Adet": true,
	"1000 Adet": true,
	Çift: true,
	Baş: true,
	"Hücre adedi": true,
	Metre: true,
	m2: true,
	m3: true,
	"1000 m3": true,
	Litre: true,
	"Litre saf alkol (%100)": true,
	Gram: true,
	Karat: true,
	"Gram fissile izotop": true,
	"Kg N": true,
	"Kg K2O": true,
	"Kg KOH": true,
	"Kg NaOH": true,
	"Kg P2O5": true,
	"Kg H2O2": true,
	"Kg U": true,
	"Kg metil amin": true,
	"Kg %90 kuru ürün": true,
	"Kg net kurutulmuş ağırlık": true,
	"Kg kolin klorür": true,
	"1000 kWh": true,
	TJ: true,
	GT: true,
	"ct/l": true,
	"t CO2": true,
	"Birim yok": true,
};
export const UNITS = Object.keys(UNIT_SET) as Unit[];

/** What the list page keeps in its address. */
export type ListSearch = {
	yil?: number;
	/** A Kod or words of the name. */
	q?: string;
	/** The open branches of the tree, as `lib/tree` writes them. */
	acik?: string;
	/** Of the search results. */
	sayfa?: number;
};

// A Bölüm No is marked, so that Bölüm 10 is not Fasıl 10.
const ITEM_KEY = /^(b[1-9]\d?|\d{1,12})$/;

export const isItemKey = (key: string) => ITEM_KEY.test(key);

export function parseYear(value: unknown): number | undefined {
	const year = Number(value);
	return Number.isInteger(year) && year >= 2000 && year <= 2200
		? year
		: undefined;
}

export function parseListSearch(search: Record<string, unknown>): ListSearch {
	// The router reads `8471` in an address as a number.
	const text = (value: unknown) =>
		typeof value === "string" || typeof value === "number" ? String(value) : "";
	const q = text(search.q).trim().slice(0, 200);
	const page = Number(search.sayfa);
	return {
		yil: parseYear(search.yil),
		q: q || undefined,
		acik: parseTreeSearch(search).acik,
		sayfa: Number.isInteger(page) && page > 1 ? page : undefined,
	};
}

/** The search looks at the whole edition; without one the tree is shown. */
export const listParams = (year: number, { q, sayfa }: ListSearch) => ({
	edition: year,
	page: sayfa ?? 1,
	q,
});

export const keyOf = (item: Pick<ItemSummary, "code" | "section_no">) =>
	item.code ?? sectionKey(item.section_no ?? 0);

/** Bölüm and Fasıl names are written as titles. */
export const itemName = (item: Pick<ItemSummary, "code" | "name">) =>
	item.code === null ? titleCase(item.name) : codeName(item.code, item.name);

/** One Menşe Grubu's rate as typed; all empty means there is none. */
export type RateValues = {
	group: string;
	/** A percentage, or nothing where the rate is a text. */
	rate: string;
	/** The text of a rate that is not calculable. */
	raw: string;
	emy_rate: string;
};

/** What the form holds. Empty text is a field that is not filled. */
export type ItemValues = {
	name: string;
	description: string;
	unit: Unit | "";
	/** As typed, with a decimal comma or point. */
	legal_limit: string;
	/** Every Menşe Grubu, on a GTİP. */
	rates: RateValues[];
};

const comma = (value: string | null) => value?.replace(".", ",") ?? "";

export const rateValues = (row: RateRow): RateValues => ({
	group: row.group,
	rate: comma(row.rate),
	raw: row.raw ?? "",
	emy_rate: comma(row.emy_rate),
});

export const formValues = (item: Item): ItemValues => ({
	name: item.name,
	description: item.description ?? "",
	unit: item.unit ?? "",
	legal_limit: comma(item.legal_limit),
	rates: (item.rates ?? []).map(rateValues),
});

/** The limit as the API takes it; null if empty, undefined if it is no limit. */
export function parseLimit(typed: string): string | null | undefined {
	const text = typed.trim().replace(",", ".");
	if (!text) return null;
	return /^[0-9]{1,3}(\.[0-9]{1,3})?$/.test(text) ? text : undefined;
}

export const limitProblem = (typed: string) =>
	parseLimit(typed) === undefined ? messages.kalemler.limitProblem : undefined;

/** As `parseLimit`, up to 100: what a rate or an EMY may be. */
export function parsePercent(typed: string): string | null | undefined {
	const value = parseLimit(typed);
	return value && Number(value) > 100 ? undefined : value;
}

/** Every Cetvel's general group: its rate can be changed, never removed. */
const GENERAL_GROUP = "DU";

/** As the server tidies a description before comparing it. */
const tidy = (text: string) => text.replace(/\r\n?/g, "\n").trim();

// Compared as numbers: 12,50 is 12.5, and 0 is not empty.
const number = (text: string | null) => (text === null ? null : Number(text));

function rateChanged(typed: RateValues, row: RateRow): boolean {
	const differs = (value: string, kept: string | null) => {
		const parsed = parsePercent(value);
		return parsed === undefined || number(parsed) !== number(kept);
	};
	return (
		differs(typed.rate, row.rate) ||
		typed.raw.trim() !== (row.raw ?? "").trim() ||
		differs(typed.emy_rate, row.emy_rate)
	);
}

/** Why this rate, if changed, cannot be saved. */
export function rateProblem(
	typed: RateValues,
	row: RateRow,
): string | undefined {
	if (!rateChanged(typed, row)) return undefined;
	const t = messages.kalemler;
	const rate = parsePercent(typed.rate);
	const emy = parsePercent(typed.emy_rate);
	if (rate === undefined || emy === undefined) return t.percentProblem;
	const raw = typed.raw.trim();
	if (rate !== null && raw) return t.rateAndText;
	if (rate === null && !raw) {
		if (emy !== null) return t.emyAlone;
		if (row.group === GENERAL_GROUP) return t.generalRequired;
	}
	return undefined;
}

export const nameProblem = (typed: string) =>
	typed.trim() ? undefined : messages.kalemler.nameRequired;

/**
 * Only the fields that differ from `item`, as PATCH takes them: null clears one.
 * Unit, limit and rates are never sent for anything but a GTİP.
 */
export function changes(values: ItemValues, item: Item): ItemInput {
	const changed: ItemInput = {};
	const name = values.name.trim();
	if (name && name !== item.name.trim()) changed.name = name;
	const description = tidy(values.description);
	if (description !== tidy(item.description ?? "")) {
		changed.description = description || null;
	}
	if (item.level !== "gtip") return changed;
	if ((values.unit || null) !== item.unit) changed.unit = values.unit || null;
	const limit = parseLimit(values.legal_limit);
	if (limit !== undefined && number(limit) !== number(item.legal_limit)) {
		changed.legal_limit = limit;
	}
	const rates: RateInput[] = [];
	for (const typed of values.rates) {
		const row = item.rates?.find((each) => each.group === typed.group);
		if (!row || !rateChanged(typed, row) || rateProblem(typed, row)) continue;
		rates.push({
			group: typed.group,
			rate: parsePercent(typed.rate) ?? "",
			raw: typed.raw.trim(),
			emy_rate: parsePercent(typed.emy_rate) ?? "",
		});
	}
	if (rates.length) changed.rates = rates;
	return changed;
}

/** A new name or rate is what the Geçerli Sürüm asks a code for. */
export const needsCode = (body: ItemInput, item: Pick<Item, "is_current">) =>
	item.is_current && (body.name !== undefined || body.rates !== undefined);

/** A value of the history as the panel writes it. */
export function correctionText(
	field: Correction["field"],
	text: string,
): string {
	if (!text) return messages.kalemler.empty;
	if (field === "legal_limit") return text.replace(".", ",");
	// Percentages only: a rate that is a text keeps its points.
	return field === "rate" ? text.replace(/%(\d+)\.(\d+)/g, "%$1,$2") : text;
}

export class KalemError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
	) {
		super(message);
	}
}

/**
 * Who last edited the item, and when. A new Taslak Sürüm takes over a
 * hand-edited Açıklama without either, so no date does not mean never edited.
 */
export function editNote(
	item: Pick<Item, "edited_at" | "edited_by" | "by_hand">,
): string {
	const t = messages.kalemler;
	if (item.edited_at) {
		const who = item.edited_by ?? t.goneAccount;
		return `${t.lastEdit}: ${who}, ${formatDate(item.edited_at)}`;
	}
	return Object.values(item.by_hand).some(Boolean)
		? t.carriedOver
		: t.neverEdited;
}

/** The server's own words (already Turkish) for these. */
const TOLD = new Set([
	"edition_not_found",
	"node_not_found",
	"edition_read_only",
	"field_not_for_level",
	"validation_error",
	"code_required",
	"bad_code",
	"too_many_codes",
	"rate_and_text",
	"emy_without_rate",
	"general_rate_required",
	"unknown_group",
	"duplicate_group",
	"name_required",
]);

/** How pydantic starts the message of a validator written for the API. */
const OWN_DETAIL = "Value error, ";

type Dependencies = {
	/** Empty in a browser: the API is on the page's own origin. */
	baseUrl: string;
	fetch: (request: Request) => Promise<Response>;
	storage: Pick<Storage, "getItem">;
};

type Reply<T> = {
	data?: T;
	error?: {
		code?: string;
		message?: string;
		details?: { [key: string]: unknown }[] | null;
	};
	response: Response;
};

type Options = { headers: Record<string, string>; signal: AbortSignal };

export function kalemlerClient({ baseUrl, fetch, storage }: Dependencies) {
	const api = createClient<paths>({ baseUrl, fetch });

	/** Throws a KalemError with something to tell. */
	async function send<T>(
		request: (options: Options) => Promise<Reply<T>>,
	): Promise<T> {
		let reply: Reply<T>;
		try {
			reply = await request({
				headers: { "X-Session-Token": storage.getItem(TOKEN_KEY) ?? "" },
				signal: AbortSignal.timeout(20_000),
			});
		} catch {
			throw new KalemError(0, "unreachable", messages.kalemler.failed);
		}
		const { response, data, error } = reply;
		if (response.ok) return data as T;
		const code = error?.code ?? "";
		const detail = String(error?.details?.[0]?.msg ?? "");
		const told = detail.startsWith(OWN_DETAIL)
			? detail.slice(OWN_DETAIL.length)
			: TOLD.has(code) && error?.message;
		throw new KalemError(
			response.status,
			code,
			// The guard's 404: the Oturum is no longer a Yönetici's.
			code === "not_found"
				? messages.kalemler.noAccess
				: told || messages.kalemler.failed,
		);
	}

	return {
		list: (year: number, search: ListSearch) =>
			send<ItemPage>((options) =>
				api.GET("/api/v1/yonetim/tarife/kalemler/", {
					params: { query: listParams(year, search) },
					...options,
				}),
			),
		/** What is directly under `key`; without one, the Bölümler. */
		tree: (year: number, key: string | null) =>
			send<ItemTree>((options) => {
				const no = key === null ? null : sectionNoOf(key);
				return api.GET("/api/v1/yonetim/tarife/kalemler/{year}/agac/", {
					params: {
						path: { year },
						query:
							no === null
								? { parent_code: key ?? undefined }
								: { parent_section: no },
					},
					...options,
				});
			}),
		get: (year: number, key: string) =>
			send<Item>((options) => {
				const no = sectionNoOf(key);
				return no === null
					? api.GET("/api/v1/yonetim/tarife/kalemler/{year}/kod/{code}/", {
							params: { path: { year, code: key } },
							...options,
						})
					: api.GET("/api/v1/yonetim/tarife/kalemler/{year}/bolum/{no}/", {
							params: { path: { year, no } },
							...options,
						});
			}),
		history: (year: number, key: string, page: number) =>
			send<CorrectionPage>((options) => {
				const no = sectionNoOf(key);
				const query = { page };
				return no === null
					? api.GET(
							"/api/v1/yonetim/tarife/kalemler/{year}/kod/{code}/gecmis/",
							{ params: { path: { year, code: key }, query }, ...options },
						)
					: api.GET(
							"/api/v1/yonetim/tarife/kalemler/{year}/bolum/{no}/gecmis/",
							{ params: { path: { year, no }, query }, ...options },
						);
			}),
		update: (year: number, key: string, body: ItemInput) =>
			send<Item>((options) => {
				const no = sectionNoOf(key);
				return no === null
					? api.PATCH("/api/v1/yonetim/tarife/kalemler/{year}/kod/{code}/", {
							params: { path: { year, code: key } },
							body: body as ItemBody,
							...options,
						})
					: api.PATCH("/api/v1/yonetim/tarife/kalemler/{year}/bolum/{no}/", {
							params: { path: { year, no } },
							body: body as ItemBody,
							...options,
						});
			}),
	};
}

export const browserKalemler = () =>
	kalemlerClient({
		baseUrl: "",
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});

export const itemListKey = ["yonetim", "kalemler", "list"];
export const itemKey = (year: number, key: string) => [
	"yonetim",
	"kalemler",
	"item",
	year,
	key,
];

export const itemListQuery = (year: number, search: ListSearch) =>
	queryOptions({
		queryKey: [...itemListKey, year, listParams(year, search)],
		queryFn: () => browserKalemler().list(year, search),
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});

export const itemTreeKey = ["yonetim", "kalemler", "tree"];

/** Kept for a while, so that coming back from an item finds the tree as it was. */
export const itemTreeQuery = (year: number, key: string | null) =>
	queryOptions({
		queryKey: [...itemTreeKey, year, key],
		queryFn: () => browserKalemler().tree(year, key),
		staleTime: 30_000,
		retry: false,
	});

/** Read once: the form is the newer of the two while it is open. */
export const itemQuery = (year: number, key: string) =>
	queryOptions({
		queryKey: itemKey(year, key),
		queryFn: () => browserKalemler().get(year, key),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: 0,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
		retry: false,
	});

export const historyKey = (year: number, key: string) => [
	"yonetim",
	"kalemler",
	"history",
	year,
	key,
];

export const historyQuery = (year: number, key: string, page: number) =>
	queryOptions({
		queryKey: [...historyKey(year, key), page],
		queryFn: () => browserKalemler().history(year, key, page),
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
