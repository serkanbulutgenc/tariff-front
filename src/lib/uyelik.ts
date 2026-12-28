/**
 * The panel's side of /api/v1/yonetim/tarife/uyelik/: which Ülke is in which
 * Menşe Grubu, corrected by hand (ADR 0006 and 0007). Call it in the browser
 * only; the SSR server has no token.
 */
import { queryOptions } from "@tanstack/react-query";
import createClient from "openapi-fetch";
import type { components, paths } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";
import { parseYear } from "./kalemler";
import { messages } from "./messages";

export type MembershipOverview = components["schemas"]["MembershipOverview"];
export type GroupSummary = components["schemas"]["GroupSummary"];
export type GroupMembers = components["schemas"]["GroupMembers"];
export type CountryName = components["schemas"]["Country"];
export type MemberCorrection = components["schemas"]["MemberCorrectionOut"];
export type MemberCorrectionPage =
	components["schemas"]["MemberCorrectionPage"];
type MembersBody = components["schemas"]["MembersIn"];
export type MemberChange = MembersBody["members"][number];
/** `totp` is left out when none is asked for. */
export type MembersInput = Pick<MembersBody, "members"> & { totp?: string };

export type UyelikSearch = { yil?: number; grup?: string };

export function parseUyelikSearch(
	search: Record<string, unknown>,
): UyelikSearch {
	// The router reads a code of digits in an address as a number.
	const group =
		typeof search.grup === "string" || typeof search.grup === "number"
			? String(search.grup).slice(0, 20)
			: "";
	return { yil: parseYear(search.yil), grup: group || undefined };
}

/** One Ülke as the form holds it; `member` false is a removal not yet saved. */
export type MemberValues = {
	country: string;
	name: string;
	member: boolean;
	note: string;
};

const collator = new Intl.Collator("tr");

/** By name, as Turkish orders them. */
export const memberValues = (group: GroupMembers): MemberValues[] =>
	group.members
		.map(({ country, name, note }) => ({
			country,
			name,
			member: true,
			note,
		}))
		.sort((a, b) => collator.compare(a.name, b.name));

/** As the server tidies a note before comparing it. */
const tidy = (note: string) => note.replace(/[\r\n]+/g, " ").trim();

/**
 * Only the Ülke that differ from `group`, as PATCH takes them, so that another
 * Yönetici's change to another Ülke is not undone.
 */
export function memberChanges(
	values: MemberValues[],
	group: GroupMembers,
): MemberChange[] {
	const before = new Map(group.members.map((m) => [m.country, m.note]));
	const changes: MemberChange[] = [];
	for (const { country, member, note } of values) {
		const old = before.get(country);
		if (!member) {
			if (old !== undefined) {
				changes.push({ country, member: false, note: "" });
			}
		} else if (old === undefined || tidy(note) !== tidy(old)) {
			changes.push({ country, member: true, note: tidy(note) });
		}
	}
	return changes;
}

/** Without dots and marks, so that "cin" finds Çin and "iran" İran. */
export const foldName = (text: string) =>
	text
		.toLocaleLowerCase("tr")
		.replaceAll("ı", "i")
		.normalize("NFD")
		.replace(/\p{M}/gu, "");

export class UyelikError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
	) {
		super(message);
	}
}

/** The server's own words (already Turkish) for these. */
const TOLD = new Set([
	"edition_not_found",
	"edition_read_only",
	"group_not_found",
	"general_group",
	"unknown_country",
	"duplicate_country",
	"validation_error",
	"code_required",
	"bad_code",
	"too_many_codes",
]);

type Dependencies = {
	/** Empty in a browser: the API is on the page's own origin. */
	baseUrl: string;
	fetch: (request: Request) => Promise<Response>;
	storage: Pick<Storage, "getItem">;
};

type Reply<T> = {
	data?: T;
	error?: { code?: string; message?: string };
	response: Response;
};

type Options = { headers: Record<string, string>; signal: AbortSignal };

export function uyelikClient({ baseUrl, fetch, storage }: Dependencies) {
	const api = createClient<paths>({ baseUrl, fetch });

	/** Throws a UyelikError with something to tell. */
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
			throw new UyelikError(0, "unreachable", messages.kalemler.failed);
		}
		const { response, data, error } = reply;
		if (response.ok) return data as T;
		const code = error?.code ?? "";
		throw new UyelikError(
			response.status,
			code,
			// The guard's 404: the Oturum is no longer a Yönetici's.
			code === "not_found"
				? messages.kalemler.noAccess
				: (TOLD.has(code) && error?.message) || messages.kalemler.failed,
		);
	}

	return {
		overview: (year: number) =>
			send<MembershipOverview>((options) =>
				api.GET("/api/v1/yonetim/tarife/uyelik/{year}/", {
					params: { path: { year } },
					...options,
				}),
			),
		group: (year: number, group: string) =>
			send<GroupMembers>((options) =>
				api.GET("/api/v1/yonetim/tarife/uyelik/{year}/grup/", {
					params: { path: { year }, query: { group } },
					...options,
				}),
			),
		history: (year: number, group: string, page: number) =>
			send<MemberCorrectionPage>((options) =>
				api.GET("/api/v1/yonetim/tarife/uyelik/{year}/grup/gecmis/", {
					params: { path: { year }, query: { group, page } },
					...options,
				}),
			),
		update: (year: number, group: string, body: MembersInput) =>
			send<GroupMembers>((options) =>
				api.PATCH("/api/v1/yonetim/tarife/uyelik/{year}/grup/", {
					params: { path: { year }, query: { group } },
					body: body as MembersBody,
					...options,
				}),
			),
	};
}

export const browserUyelik = () =>
	uyelikClient({
		baseUrl: "",
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});

export const overviewKey = (year: number) => [
	"yonetim",
	"uyelik",
	"overview",
	year,
];
export const groupKey = (year: number, group: string) => [
	"yonetim",
	"uyelik",
	"group",
	year,
	group,
];
export const groupHistoryKey = (year: number, group: string) => [
	"yonetim",
	"uyelik",
	"history",
	year,
	group,
];

export const overviewQuery = (year: number) =>
	queryOptions({
		queryKey: overviewKey(year),
		queryFn: () => browserUyelik().overview(year),
		staleTime: 0,
		retry: false,
	});

/** Read once: the form is the newer of the two while it is open. */
export const groupQuery = (year: number, group: string) =>
	queryOptions({
		queryKey: groupKey(year, group),
		queryFn: () => browserUyelik().group(year, group),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: 0,
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
		retry: false,
	});

export const groupHistoryQuery = (year: number, group: string, page: number) =>
	queryOptions({
		queryKey: [...groupHistoryKey(year, group), page],
		queryFn: () => browserUyelik().history(year, group, page),
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
