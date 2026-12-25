/**
 * The panel's side of /api/v1/yonetim/tarife/: upload the source files, try
 * them, import them into the draft (the item fields also into the Geçerli
 * Sürüm). Call it in the browser only; the SSR server has no token.
 */
import { queryOptions } from "@tanstack/react-query";
import createClient from "openapi-fetch";
import type { components, paths } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";

export type Overview = components["schemas"]["Overview"];
export type TarifeJob = components["schemas"]["TariffJobOut"];
export type TarifeJobDetail = components["schemas"]["TariffJobDetail"];
export type Upload = components["schemas"]["UploadOut"];
export type Kind = TarifeJob["kind"];
/** What the import form offers; the others are made by publishing. */
export type RunKind = "tree" | "rates" | "items";
export type FileKind = "tree" | "rates" | "groups" | "items";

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

/** The server's own words (already Turkish) for these. */
const TOLD = new Set([
	"no_files",
	"file_empty",
	"file_too_large",
	"files_missing",
	"upload_not_found",
	"upload_in_use",
	"job_not_found",
	"job_not_queued",
	"tariff_job_running",
	"dry_run_required",
	"year_mismatch",
	"bad_code",
	"too_many_codes",
	"edition_not_found",
	"edition_current",
]);

const REQUEST_MS = 20_000;
/** A file of 16 MB over a slow line. */
const UPLOAD_MS = 5 * 60_000;

export const isActive = (job: Pick<TarifeJob, "state">) =>
	job.state === "queued" || job.state === "running";

/** Whether this very upload, kind and year has been tried successfully. */
export function wasTried(
	jobs: TarifeJob[],
	upload: number,
	kind: Kind,
	year: number,
) {
	return jobs.some(
		(job) =>
			job.dry_run &&
			job.state === "succeeded" &&
			job.upload_id === upload &&
			job.kind === kind &&
			job.year === year,
	);
}

export function tarifeClient({ baseUrl, fetch, storage }: Dependencies) {
	const api = createClient<paths>({ baseUrl, fetch });

	/** Throws an Error with something to tell. */
	async function send<T>(
		request: (options: Options) => Promise<Reply<T>>,
		timeout = REQUEST_MS,
	): Promise<T> {
		let reply: Reply<T>;
		try {
			reply = await request({
				headers: { "X-Session-Token": storage.getItem(TOKEN_KEY) ?? "" },
				signal: AbortSignal.timeout(timeout),
			});
		} catch {
			throw new Error(messages.tarife.failed);
		}
		const { response, data, error } = reply;
		if (response.ok) return data as T;
		if (error?.code && TOLD.has(error.code) && error.message) {
			throw new Error(error.message);
		}
		// The guard's 404: the Oturum is no longer a Yönetici's.
		throw new Error(
			error?.code === "not_found"
				? messages.tarife.noAccess
				: messages.tarife.failed,
		);
	}

	const job = (id: number) => ({ path: { job_id: id } });

	return {
		overview: () =>
			send<Overview>((options) => api.GET("/api/v1/yonetim/tarife/", options)),
		upload: (files: Partial<Record<FileKind, File>>) =>
			send<Upload>(
				(options) =>
					api.POST("/api/v1/yonetim/tarife/yuklemeler/", {
						// The schema calls a file a string; the browser sets the boundary.
						body: {} as { tree?: string },
						bodySerializer: () => {
							const form = new FormData();
							for (const [kind, file] of Object.entries(files)) {
								if (file) form.append(kind, file);
							}
							return form;
						},
						...options,
					}),
				UPLOAD_MS,
			),
		removeUpload: (id: number) =>
			send<void>((options) =>
				api.DELETE("/api/v1/yonetim/tarife/yuklemeler/{upload_id}/", {
					params: { path: { upload_id: id } },
					...options,
				}),
			),
		start: (body: {
			upload: number;
			kind: RunKind;
			year: number;
			dryRun: boolean;
		}) =>
			send<TarifeJob>((options) =>
				api.POST("/api/v1/yonetim/tarife/isler/", {
					body: {
						upload_id: body.upload,
						kind: body.kind,
						year: body.year,
						dry_run: body.dryRun,
					},
					...options,
				}),
			),
		publish: (body: { year: number; typedYear: string; code: string }) =>
			send<TarifeJob>((options) =>
				api.POST("/api/v1/yonetim/tarife/yayinlar/", {
					body: {
						year: body.year,
						confirm_year: body.typedYear,
						code: body.code,
					},
					...options,
				}),
			),
		job: (id: number) =>
			send<TarifeJobDetail>((options) =>
				api.GET("/api/v1/yonetim/tarife/isler/{job_id}/", {
					params: job(id),
					...options,
				}),
			),
		cancel: (id: number) =>
			send<TarifeJob>((options) =>
				api.POST("/api/v1/yonetim/tarife/isler/{job_id}/cancel/", {
					params: job(id),
					...options,
				}),
			),
	};
}

export const browserTarife = () =>
	tarifeClient({
		baseUrl: "",
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});

export const tarifeKey = ["yonetim", "tarife"];

/** Asked again every few seconds for as long as a job is waiting or running. */
export const POLL_MS = 3000;
export const pollWhileActive = (jobs: TarifeJob[] | undefined) =>
	jobs?.some(isActive) ? POLL_MS : false;

export const tarifeQuery = () =>
	queryOptions({
		queryKey: tarifeKey,
		queryFn: () => browserTarife().overview(),
		staleTime: 0,
		gcTime: 0,
		retry: false,
		refetchInterval: (query) => pollWhileActive(query.state.data?.jobs),
	});

/** The report can be long; it is asked for only when opened. */
export const tarifeJobQuery = (id: number) =>
	queryOptions({
		queryKey: [...tarifeKey, "job", id],
		queryFn: () => browserTarife().job(id),
		staleTime: 0,
		gcTime: 0,
		retry: false,
		refetchInterval: (query) =>
			query.state.data && isActive(query.state.data) ? POLL_MS : false,
	});

const sizes = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export function formatSize(bytes: number | null | undefined) {
	if (bytes == null) return messages.tarife.none;
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${sizes.format(bytes / 1024)} KB`;
	return `${sizes.format(bytes / 1024 / 1024)} MB`;
}
