/**
 * The panel's side of /api/v1/yonetim/tarife/kalemler/: find an item and
 * correct its Açıklama, Ölçü Birimi and Kanuni Vergi Haddi (ADR 0005). Call it
 * in the browser only; the SSR server has no token.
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
export type ItemInput = components["schemas"]["ItemIn"];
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

/** What the form holds. Empty text is a field that is not filled. */
export type ItemValues = {
	description: string;
	unit: Unit | "";
	/** As typed, with a decimal comma or point. */
	legal_limit: string;
};

export const formValues = (item: Item): ItemValues => ({
	description: item.description ?? "",
	unit: item.unit ?? "",
	legal_limit: item.legal_limit?.replace(".", ",") ?? "",
});

/** The limit as the API takes it; null if empty, undefined if it is no limit. */
export function parseLimit(typed: string): string | null | undefined {
	const text = typed.trim().replace(",", ".");
	if (!text) return null;
	return /^[0-9]{1,3}(\.[0-9]{1,3})?$/.test(text) ? text : undefined;
}

export const limitProblem = (typed: string) =>
	parseLimit(typed) === undefined ? messages.kalemler.limitProblem : undefined;

/** As the server tidies a description before comparing it. */
const tidy = (text: string) => text.replace(/\r\n?/g, "\n").trim();

/**
 * Only the fields that differ from `item`, as PATCH takes them: null clears one.
 * Unit and limit are never sent for anything but a GTİP, not even as null.
 */
export function changes(values: ItemValues, item: Item): ItemInput {
	const changed: ItemInput = {};
	const description = tidy(values.description);
	if (description !== tidy(item.description ?? "")) {
		changed.description = description || null;
	}
	if (item.level !== "gtip") return changed;
	if ((values.unit || null) !== item.unit) changed.unit = values.unit || null;
	const limit = parseLimit(values.legal_limit);
	// Compared as numbers: 12,50 is 12.5, and 0 is not empty.
	const number = (text: string | null) => (text === null ? null : Number(text));
	if (limit !== undefined && number(limit) !== number(item.legal_limit)) {
		changed.legal_limit = limit;
	}
	return changed;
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
		update: (year: number, key: string, body: ItemInput) =>
			send<Item>((options) => {
				const no = sectionNoOf(key);
				return no === null
					? api.PATCH("/api/v1/yonetim/tarife/kalemler/{year}/kod/{code}/", {
							params: { path: { year, code: key } },
							body,
							...options,
						})
					: api.PATCH("/api/v1/yonetim/tarife/kalemler/{year}/bolum/{no}/", {
							params: { path: { year, no } },
							body,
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
