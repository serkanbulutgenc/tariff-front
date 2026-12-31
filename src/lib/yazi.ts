/**
 * The panel's side of /api/v1/yonetim/yazilar/. Call it in the browser only; the
 * SSR server has no token.
 */
import { queryOptions } from "@tanstack/react-query";
import createClient from "openapi-fetch";
import type { components, paths } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";

export type Yazi = components["schemas"]["YaziOut"];
export type YaziSummary = components["schemas"]["YaziSummary"];
export type YaziPage = components["schemas"]["YaziPage"];
/** Which Yazılar the list shows: all, those fetched from the Resmî Gazete, or the rest. */
export type YaziSource = "gazette" | "own";

type ListQuery = NonNullable<
	paths["/api/v1/yonetim/yazilar/"]["get"]["parameters"]["query"]
>;
export type YaziState = NonNullable<ListQuery["status"]>;
export type YaziSort = NonNullable<ListQuery["sort"]>;

export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
const SOURCES: YaziSource[] = ["own", "gazette"];
export const STATES: YaziState[] = ["published", "unpublished", "changed"];
const SORTS: YaziSort[] = [
	"saved_at",
	"title",
	"gazette_date",
	"published_at",
	"updated_at",
];

/** The list's address; what is left out is the default. */
export type ListSearch = {
	kaynak?: YaziSource;
	durum?: YaziState;
	q?: string;
	sirala?: YaziSort;
	yon?: "asc";
	sayfa?: number;
	boyut?: 20 | 50;
};

export function parseYaziSearch(search: Record<string, unknown>): ListSearch {
	const one = <T>(allowed: readonly T[], value: unknown) =>
		allowed.find((item) => item === value);
	// The router reads `8471` in an address as a number.
	const q =
		typeof search.q === "string" || typeof search.q === "number"
			? String(search.q).trim().slice(0, 200)
			: "";
	const page = Number(search.sayfa);
	const sort = one(SORTS, search.sirala);
	const order = search.yon === "asc" ? "asc" : undefined;
	return {
		kaynak: one(SOURCES, search.kaynak),
		durum: one(STATES, search.durum),
		q: q || undefined,
		// The default order is left out of the address.
		sirala: sort === "saved_at" && !order ? undefined : sort,
		yon: order,
		sayfa: Number.isInteger(page) && page > 1 ? page : undefined,
		boyut: one([20, 50] as const, Number(search.boyut)),
	};
}

export const listParams = (search: ListSearch) => ({
	page: search.sayfa ?? 1,
	page_size: search.boyut ?? PAGE_SIZES[0],
	source: search.kaynak,
	status: search.durum,
	q: search.q,
	sort: search.sirala ?? "saved_at",
	order: search.yon ?? ("desc" as const),
});
export type ListParams = ReturnType<typeof listParams>;

/** The columns that can be hidden; the title always shows. */
export const COLUMNS = [
	"published",
	"gazette_date",
	"published_at",
	"updated_at",
	"saved_at",
] as const;
export type Columns = Record<(typeof COLUMNS)[number], boolean>;
export const COLUMNS_KEY = "panel.yazi.columns";
const DEFAULT_COLUMNS: Columns = {
	published: true,
	gazette_date: true,
	published_at: false,
	updated_at: false,
	saved_at: true,
};

/** The stored choice; whatever it does not say is the default. */
export function parseColumns(stored: string | null): Columns {
	let chosen: Record<string, unknown> = {};
	try {
		chosen = JSON.parse(stored ?? "{}") ?? {};
	} catch {
		// Not ours, or cut short: the defaults.
	}
	return Object.fromEntries(
		COLUMNS.map((id) => {
			const value = chosen[id];
			return [id, typeof value === "boolean" ? value : DEFAULT_COLUMNS[id]];
		}),
	) as Columns;
}

/** A Yazı that is not on the server yet. */
export const NEW_YAZI: Yazi = {
	id: 0,
	title: "",
	slug: "",
	published: false,
	has_changes: false,
	published_at: null,
	updated_at: null,
	saved_at: "",
	gazette_date: null,
	summary: "",
	body: "",
	cover_image: "",
	source_url: "",
	codes: [],
};

export type YaziInput = components["schemas"]["YaziIn"];
export type Upload = components["schemas"]["DosyaOut"];

/** What the server takes; the same limit is checked here to save the upload. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const UPLOAD_TYPES =
	".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,image/jpeg,image/png,image/webp,application/pdf";
export const COVER_TYPES =
	".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

/** The fields that the form holds. */
export type YaziValues = {
	title: string;
	summary: string;
	body: string;
	cover_image: string;
	source_url: string;
	codes: string[];
	slug: string;
};

export const formValues = (yazi: Yazi): YaziValues => ({
	title: yazi.title,
	summary: yazi.summary,
	body: yazi.body,
	cover_image: yazi.cover_image,
	source_url: yazi.source_url,
	codes: yazi.codes.map(({ code }) => code),
	slug: yazi.slug,
});

/** What autosave sends: all but the slug, which is not saved while typed. */
export function content({ slug: _, ...fields }: YaziValues): YaziInput {
	return fields;
}

/** The request body; the slug only if it was changed from the server's. */
export function payload(values: YaziValues, serverSlug: string): YaziInput {
	return values.slug === serverSlug
		? content(values)
		: { ...content(values), slug: values.slug };
}

function isWebUrl(value: string): boolean {
	return /^https?:\/\/[^\s/]+\.[^\s]*$/i.test(value.trim());
}

export const titleProblem = (title: string) =>
	title.trim() ? undefined : messages.yazi.problems.title;

export const sourceUrlProblem = (url: string) =>
	!url.trim() || isWebUrl(url) ? undefined : messages.yazi.problems.url;

/** An uploaded picture: the page's CSP loads images from this site only. */
const COVER_PATH = /^\/media\/[0-9a-f]{32}\.(?:jpg|png|webp)$/;

export const coverProblem = (path: string) =>
	!path || COVER_PATH.test(path) ? undefined : messages.yazi.problems.cover;

export const uploadProblem = (file: File) =>
	file.size > MAX_UPLOAD_BYTES ? messages.yazi.upload.tooLarge : undefined;

/** What goes in the text for an upload: a picture, or a link to the file. */
export function markdownFor(upload: Upload, filename: string): string {
	const name = filename
		.replace(/\.[^.]*$/, "")
		.replace(/[[\]()\\<>`*_!]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	return upload.image
		? `![${name}](${upload.url})`
		: `[${name || filename}](${upload.url})`;
}

/** `text` with `insert` at `at`, as a paragraph of its own. */
export function insertAt(text: string, at: number, insert: string) {
	const before = text.slice(0, at);
	const after = text.slice(at);
	const lead =
		before === "" || before.endsWith("\n\n")
			? ""
			: before.endsWith("\n")
				? "\n"
				: "\n\n";
	const trail =
		after === "" || after.startsWith("\n\n")
			? ""
			: after.startsWith("\n")
				? "\n"
				: "\n\n";
	const head = `${before}${lead}${insert}${trail}`;
	return { text: head + after, caret: head.length };
}

/** Whether the server would accept these, as far as the browser can tell. */
export const savable = (values: YaziValues) =>
	!titleProblem(values.title) &&
	!sourceUrlProblem(values.source_url) &&
	!coverProblem(values.cover_image);

export class YaziError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
	) {
		super(message);
	}
}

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

/** How pydantic starts the message of a validator written here. */
const OWN_DETAIL = "Value error, ";

type Options = { headers: Record<string, string>; signal: AbortSignal };

export function yaziClient({ baseUrl, fetch, storage }: Dependencies) {
	const api = createClient<paths>({ baseUrl, fetch });

	/** Throws a YaziError with something to tell. */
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
			throw new YaziError(0, "unreachable", messages.yazi.failed);
		}
		const { response, data, error } = reply;
		if (response.ok) return data as T;
		// Only the API's own explanations are in Turkish; pydantic's are not.
		const detail = String(error?.details?.[0]?.msg ?? "");
		const message = detail.startsWith(OWN_DETAIL)
			? detail.slice(OWN_DETAIL.length)
			: error?.message;
		throw new YaziError(
			response.status,
			error?.code ?? "",
			// The guard's 404: the Oturum is no longer a Yönetici's.
			error?.code === "not_found"
				? messages.yazi.noAccess
				: message || messages.yazi.failed,
		);
	}

	const path = (id: number) => ({ path: { yazi_id: id } });

	return {
		/** A picture or an attachment; its `url` goes in the text or the cover. */
		upload: (file: File) =>
			send<Upload>((options) =>
				api.POST("/api/v1/yonetim/dosyalar/", {
					// The browser writes the multipart boundary itself.
					body: { file: file as unknown as string },
					bodySerializer: () => {
						const form = new FormData();
						form.append("file", file);
						return form;
					},
					...options,
					// A 10 MB file takes longer than a save.
					signal: AbortSignal.timeout(120_000),
				}),
			),
		list: (query: ListParams) =>
			send<YaziPage>((options) =>
				api.GET("/api/v1/yonetim/yazilar/", {
					params: { query },
					...options,
				}),
			),
		get: (id: number) =>
			send<Yazi>((options) =>
				api.GET("/api/v1/yonetim/yazilar/{yazi_id}/", {
					params: path(id),
					...options,
				}),
			),
		create: (title: string) =>
			send<Yazi>((options) =>
				api.POST("/api/v1/yonetim/yazilar/", { body: { title }, ...options }),
			),
		save: (id: number, body: YaziInput) =>
			send<Yazi>((options) =>
				api.PUT("/api/v1/yonetim/yazilar/{yazi_id}/", {
					params: path(id),
					body,
					...options,
				}),
			),
		publish: (id: number, body: YaziInput) =>
			send<Yazi>((options) =>
				api.POST("/api/v1/yonetim/yazilar/{yazi_id}/publish/", {
					params: path(id),
					body,
					...options,
				}),
			),
		unpublish: (id: number) =>
			send<Yazi>((options) =>
				api.POST("/api/v1/yonetim/yazilar/{yazi_id}/unpublish/", {
					params: path(id),
					...options,
				}),
			),
		remove: (id: number) =>
			send<void>((options) =>
				api.DELETE("/api/v1/yonetim/yazilar/{yazi_id}/", {
					params: path(id),
					...options,
				}),
			),
	};
}

export const browserYazilar = () =>
	yaziClient({
		baseUrl: "",
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});

export const yaziListKey = ["yonetim", "yazilar"];
export const yaziKey = (id: number) => ["yonetim", "yazi", id];

export const yaziListQuery = (params: ListParams) =>
	queryOptions({
		queryKey: [...yaziListKey, params],
		queryFn: () => browserYazilar().list(params),
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});

/** Read once: the form is the newer of the two while it is open. */
export const yaziQuery = (id: number) =>
	queryOptions({
		queryKey: yaziKey(id),
		queryFn: () => browserYazilar().get(id),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: 0,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
		retry: false,
	});

const dates = new Intl.DateTimeFormat("tr-TR", {
	dateStyle: "medium",
	timeStyle: "short",
});

export const formatDate = (value: string | null) =>
	value ? dates.format(new Date(value)) : "—";

const days = new Intl.DateTimeFormat("tr-TR", {
	dateStyle: "medium",
	timeZone: "UTC",
});

/** A calendar date ("2030-11-05"), shown as it is whatever the browser's zone. */
export const formatDay = (value: string | null | undefined) =>
	value ? days.format(new Date(`${value}T00:00:00Z`)) : "—";
