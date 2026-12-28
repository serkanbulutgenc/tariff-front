/**
 * The panel's side of /api/v1/yonetim/tarife/: upload the source files, try
 * them, import them into the draft (the item fields and the Ülke membership
 * also into the Geçerli Sürüm). Call it in the browser only; the SSR server has no token.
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
export type RunKind = "tree" | "rates" | "items" | "members";
export type FileKind = "tree" | "rates" | "groups" | "items" | "members";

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
	"code_required",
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

const NEEDS: Record<RunKind, FileKind[]> = {
	tree: ["tree"],
	rates: ["rates", "groups"],
	items: ["items"],
	members: ["members"],
};

const holds = (upload: Upload, kind: FileKind) =>
	upload[`${kind}_size`] != null;

/** The newest upload with every file this kind of job reads. */
export const uploadFor = (uploads: Upload[], kind: RunKind) =>
	uploads.find((upload) => NEEDS[kind].every((file) => holds(upload, file)));

/** The newest upload of this file that came without a year's other files. */
const aloneUpload = (uploads: Upload[], kind: "items" | "members") =>
	uploads.find(
		(upload) =>
			holds(upload, kind) &&
			!(["tree", "rates", "groups", "items", "members"] as const).some(
				(file) => file !== kind && holds(upload, file),
			),
	);

/** The mid-year file comes alone; one that came with a year's files is not it. */
export const midYearUpload = (uploads: Upload[]) =>
	aloneUpload(uploads, "items");

/** The membership alone, as against the one sent with a year's rates. */
export const membersUpload = (uploads: Upload[]) =>
	aloneUpload(uploads, "members");

/** The Ülke membership can be loaded into a Taslak or the Geçerli Sürüm. */
export const writableEditions = (editions: Overview["editions"]) =>
	editions.filter((e) => e.is_current || !e.published);

/**
 * The uploads still meant for ``year``: not those already imported into another
 * year, nor those sent before another year was published.
 */
export const uploadsFor = (
	uploads: Upload[],
	jobs: TarifeJob[],
	year: number,
) =>
	uploads.filter(
		(upload) =>
			!jobs.some(
				(job) =>
					job.year !== year &&
					!job.dry_run &&
					job.state === "succeeded" &&
					(job.upload_id === upload.id ||
						(job.kind === "publish" && !newer(upload, job))),
			),
	);

/** The newest job of this very upload, kind and year. */
export const jobFor = (
	jobs: TarifeJob[],
	upload: number,
	kind: Kind,
	year: number,
) =>
	jobs.find(
		(job) => job.upload_id === upload && job.kind === kind && job.year === year,
	);

const lastImport = (jobs: TarifeJob[], kind: RunKind, year: number) =>
	jobs.find(
		(job) =>
			job.kind === kind &&
			job.year === year &&
			!job.dry_run &&
			job.state === "succeeded",
	);

const newer = (upload: Upload | undefined, job: TarifeJob) =>
	upload !== undefined &&
	Date.parse(upload.created_at) > Date.parse(job.created_at);

/** The draft already being prepared, else the year after the Geçerli Sürüm. */
export function defaultYear(
	editions: Overview["editions"],
	thisYear = new Date().getFullYear(),
) {
	const current = editions.find((e) => e.is_current)?.year;
	const drafts = editions
		.filter((e) => !e.published && e.year > (current ?? 0))
		.map((e) => e.year);
	if (drafts.length) return Math.min(...drafts);
	return current === undefined ? thisYear : current + 1;
}

export const YEAR_STEPS = ["upload", "tree", "rates", "publish"] as const;
export type YearStep = (typeof YEAR_STEPS)[number];

/**
 * Where preparing a year stands. The job history is short, so what is missing
 * from it can only send the Yönetici back a step, never lock anything: the
 * editions list offers publishing whatever this says.
 */
export function yearStep(
	{ editions, uploads, jobs }: Overview,
	year: number,
): YearStep {
	// The membership alone is not one of the year's steps.
	const active = jobs.find(
		(job) => isActive(job) && job.year === year && job.kind !== "members",
	);
	if (active) {
		if (active.kind === "tree" || active.kind === "rates") return active.kind;
		return "publish";
	}
	const usable = uploadsFor(uploads, jobs, year);
	const tree = uploadFor(usable, "tree");
	const treeImport = lastImport(jobs, "tree", year);
	const draft = editions.some((e) => e.year === year && !e.published);
	if (!draft || (treeImport && newer(tree, treeImport))) {
		return tree ? "tree" : "upload";
	}
	const rates = uploadFor(usable, "rates");
	const ratesImport = lastImport(jobs, "rates", year);
	// Importing the tree again removes the rates.
	const ratesDone =
		ratesImport &&
		!newer(rates, ratesImport) &&
		!(treeImport && treeImport.id > ratesImport.id);
	if (!ratesDone) return rates ? "rates" : "upload";
	return "publish";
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
			/** Of the authenticator app; only where the server asks for one. */
			code?: string;
		}) =>
			send<TarifeJob>((options) =>
				api.POST("/api/v1/yonetim/tarife/isler/", {
					body: {
						upload_id: body.upload,
						kind: body.kind,
						year: body.year,
						dry_run: body.dryRun,
						code: body.code ?? "",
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
