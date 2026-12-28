import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";
import {
	defaultYear,
	formatSize,
	membersUpload,
	midYearUpload,
	type Overview,
	pollWhileActive,
	type TarifeJob,
	tarifeClient,
	type Upload,
	uploadFor,
	uploadsFor,
	wasTried,
	writableEditions,
	yearStep,
} from "./tarife";

function client(status: number, body: object = {}) {
	const fetch = vi.fn(async (_request: Request) =>
		status === 204
			? new Response(null, { status })
			: Response.json(body, { status }),
	);
	const storage = {
		getItem: (key: string) => (key === TOKEN_KEY ? "t1" : null),
	};
	return {
		api: tarifeClient({ baseUrl: "http://site", fetch, storage }),
		fetch,
	};
}

const request = (fetch: ReturnType<typeof client>["fetch"]) =>
	fetch.mock.calls[0][0];

const job = (extra: Partial<TarifeJob>): TarifeJob => ({
	id: 1,
	upload_id: 3,
	kind: "tree",
	year: 2027,
	dry_run: true,
	state: "succeeded",
	step: "",
	error: "",
	has_report: true,
	dump: "",
	created_at: "2026-12-20T10:00:00Z",
	started_at: null,
	finished_at: null,
	...extra,
});

describe("tarifeClient", () => {
	it("asks to publish with the year typed and the code, with the token", async () => {
		const { api, fetch } = client(201, { id: 9 });

		await api.publish({ year: 2027, typedYear: "2027", code: "123456" });

		const sent = request(fetch);
		expect(sent.method).toBe("POST");
		expect(sent.url).toBe("http://site/api/v1/yonetim/tarife/yayinlar/");
		expect(sent.headers.get("x-session-token")).toBe("t1");
		expect(await sent.json()).toEqual({
			year: 2027,
			confirm_year: "2027",
			code: "123456",
		});
	});

	it.each([
		"bad_code",
		"year_mismatch",
		"too_many_codes",
		"edition_current",
		"code_required",
	])("tells the server's own words for %s", async (code) => {
		const { api } = client(422, { code, message: "Sunucunun sözü." });

		await expect(
			api.publish({ year: 2027, typedYear: "2027", code: "123456" }),
		).rejects.toThrow("Sunucunun sözü.");
	});

	it("uploads the chosen files as a form, with the token", async () => {
		const { api, fetch } = client(201, { id: 5 });
		const tree = new File(['{"tariffs": []}'], "yerel-ad.json");

		await api.upload({ tree });

		const sent = request(fetch);
		expect(sent.method).toBe("POST");
		expect(sent.url).toBe("http://site/api/v1/yonetim/tarife/yuklemeler/");
		expect(sent.headers.get("x-session-token")).toBe("t1");
		expect(sent.headers.get("content-type")).toMatch(/^multipart\/form-data/);
		const form = await sent.formData();
		expect([...form.keys()]).toEqual(["tree"]);
		expect((form.get("tree") as File).size).toBe(15);
	});

	it("uploads the item fields file alone and tries it", async () => {
		const { api, fetch } = client(201, { id: 5 });

		await api.upload({ items: new File(["code\n"], "kalem.csv") });
		await api.start({ upload: 5, kind: "items", year: 2026, dryRun: true });

		const form = await request(fetch).formData();
		expect([...form.keys()]).toEqual(["items"]);
		expect(await fetch.mock.calls[1][0].json()).toEqual({
			upload_id: 5,
			kind: "items",
			year: 2026,
			dry_run: true,
			code: "",
		});
	});

	it("starts a job with the upload, the kind, the year and whether it is a try", async () => {
		const { api, fetch } = client(201, { id: 9 });

		await api.start({ upload: 3, kind: "rates", year: 2027, dryRun: false });

		expect(request(fetch).url).toBe("http://site/api/v1/yonetim/tarife/isler/");
		expect(await request(fetch).json()).toEqual({
			upload_id: 3,
			kind: "rates",
			year: 2027,
			dry_run: false,
			code: "",
		});
	});

	it("sends the code to apply the membership to the Geçerli Sürüm", async () => {
		const { api, fetch } = client(201, { id: 9 });

		await api.start({
			upload: 3,
			kind: "members",
			year: 2026,
			dryRun: false,
			code: "123456",
		});

		expect(await request(fetch).json()).toMatchObject({
			kind: "members",
			code: "123456",
		});
	});

	it.each([
		["cancel", "POST", "7/cancel/"],
		["job", "GET", "7/"],
	] as const)("sends %s for one job", async (action, method, path) => {
		const { api, fetch } = client(200, { id: 7 });

		await api[action](7);

		expect(request(fetch).method).toBe(method);
		expect(request(fetch).url).toBe(
			`http://site/api/v1/yonetim/tarife/isler/${path}`,
		);
	});

	it("deletes an upload", async () => {
		const { api, fetch } = client(204);

		await api.removeUpload(4);

		expect(request(fetch).method).toBe("DELETE");
		expect(request(fetch).url).toBe(
			"http://site/api/v1/yonetim/tarife/yuklemeler/4/",
		);
	});

	it("tells what the server said about a refused file or job", async () => {
		const { api } = client(413, {
			code: "file_too_large",
			message: "rates.csv en çok 10 MB olabilir.",
		});

		await expect(
			api.upload({ rates: new File(["x"], "r.csv") }),
		).rejects.toThrow("rates.csv en çok 10 MB olabilir.");
	});

	it("says the Oturum is over on the guard's 404", async () => {
		const { api } = client(404, { code: "not_found", message: "Bulunamadı" });

		await expect(api.overview()).rejects.toThrow(messages.tarife.noAccess);
	});

	it("does not pass on anything else the server says", async () => {
		const { api } = client(500, { code: "boom", message: "SELECT secret" });

		await expect(api.overview()).rejects.toThrow(messages.tarife.failed);
	});

	it("fails with something to tell when the network does", async () => {
		const api = tarifeClient({
			baseUrl: "http://site",
			fetch: () => Promise.reject(new Error("offline")),
			storage: { getItem: () => null },
		});

		await expect(api.overview()).rejects.toThrow(messages.tarife.failed);
	});
});

describe("wasTried", () => {
	const jobs = [job({})];

	it("is true for the same upload, kind and year after a successful try", () => {
		expect(wasTried(jobs, 3, "tree", 2027)).toBe(true);
	});

	it.each([
		[4, "tree", 2027],
		[3, "rates", 2027],
		[3, "tree", 2028],
	] as const)("is false for upload %s, %s, %s", (upload, kind, year) => {
		expect(wasTried(jobs, upload, kind, year)).toBe(false);
	});

	it("is false for a failed try or an import", () => {
		expect(wasTried([job({ state: "failed" })], 3, "tree", 2027)).toBe(false);
		expect(wasTried([job({ dry_run: false })], 3, "tree", 2027)).toBe(false);
	});
});

describe("progress", () => {
	it("is asked for while a job waits or runs, and no longer after", () => {
		expect(pollWhileActive([job({ state: "queued" })])).toBe(3000);
		expect(pollWhileActive([job({ state: "running" })])).toBe(3000);
		expect(pollWhileActive([job({ state: "succeeded" })])).toBe(false);
		expect(pollWhileActive(undefined)).toBe(false);
	});

	it("formats sizes in Turkish", () => {
		expect(formatSize(null)).toBe(messages.tarife.none);
		expect(formatSize(900)).toBe("900 B");
		expect(formatSize(3_871_644)).toBe("3,7 MB");
		expect(formatSize(16 * 1024 * 1024)).toBe("16 MB");
	});
});

const upload = (id: number, files: string, day = id): Upload => ({
	id,
	created_at: `2026-12-${String(day).padStart(2, "0")}T09:00:00Z`,
	tree_size: files.includes("tree") ? 1 : null,
	rates_size: files.includes("rates") ? 1 : null,
	groups_size: files.includes("groups") ? 1 : null,
	items_size: files.includes("items") ? 1 : null,
	members_size: files.includes("members") ? 1 : null,
});

const edition = (year: number, state: "current" | "published" | "draft") => ({
	year,
	is_current: state === "current",
	published: state !== "draft",
});

/** An import that succeeded on the given day, from upload 1. */
const imported = (id: number, kind: "tree" | "rates", day: number) =>
	job({
		id,
		kind,
		upload_id: 1,
		dry_run: false,
		created_at: `2026-12-${String(day).padStart(2, "0")}T10:00:00Z`,
	});

const overview = (extra: Partial<Overview>): Overview => ({
	limits: { tree: 1, rates: 1, groups: 1, items: 1, members: 1 },
	editions: [edition(2026, "current")],
	uploads: [],
	jobs: [],
	...extra,
});

describe("uploads", () => {
	const uploads = [
		upload(3, "items"),
		upload(2, "rates"),
		upload(1, "tree rates groups items"),
	];

	it("takes the newest upload holding every file the job reads", () => {
		expect(uploadFor(uploads, "tree")?.id).toBe(1);
		expect(uploadFor(uploads, "rates")?.id).toBe(1);
		expect(uploadFor(uploads, "items")?.id).toBe(3);
	});

	it("takes only an items file sent alone for the mid-year path", () => {
		expect(midYearUpload(uploads)?.id).toBe(3);
		expect(midYearUpload([uploads[2]])).toBeUndefined();
	});
});

describe("membership uploads", () => {
	const uploads = [
		upload(3, "rates groups members"),
		upload(2, "members"),
		upload(1, "items"),
	];

	it("takes only a members file sent alone for the membership tab", () => {
		expect(membersUpload(uploads)?.id).toBe(2);
		expect(midYearUpload(uploads)?.id).toBe(1);
	});

	it("loads into a Taslak or the Geçerli Sürüm only", () => {
		const editions = [
			edition(2027, "draft"),
			edition(2026, "current"),
			edition(2025, "published"),
		];
		expect(writableEditions(editions).map((e) => e.year)).toEqual([2027, 2026]);
	});

	it("does not move the year's steps while it runs", () => {
		const jobs = [job({ state: "running", kind: "members" })];
		expect(yearStep(overview({ jobs }), 2027)).toBe("upload");
	});
});

describe("uploadsFor", () => {
	const uploads = [upload(3, "items", 8), upload(2, "items", 4)];

	it("leaves out what was sent before another year was published", () => {
		const jobs = [
			job({
				kind: "publish",
				upload_id: null,
				year: 2027,
				dry_run: false,
				created_at: "2026-12-06T10:00:00Z",
			}),
		];
		expect(uploadsFor(uploads, jobs, 2028).map((u) => u.id)).toEqual([3]);
		expect(uploadsFor(uploads, jobs, 2027)).toHaveLength(2);
	});
});

describe("defaultYear", () => {
	it("is the draft after the Geçerli Sürüm, even past New Year", () => {
		const editions = [
			edition(2028, "draft"),
			edition(2027, "draft"),
			edition(2026, "current"),
		];
		expect(defaultYear(editions, 2027)).toBe(2027);
	});

	it("is otherwise the year after the Geçerli Sürüm", () => {
		expect(defaultYear([edition(2026, "current")], 2027)).toBe(2027);
		expect(defaultYear([], 2027)).toBe(2027);
	});
});

describe("yearStep", () => {
	const all = [upload(1, "tree rates groups")];
	const draft = [edition(2027, "draft"), edition(2026, "current")];
	const both = [imported(2, "rates", 3), imported(1, "tree", 2)];

	it("asks for files first, then the tree, the rates and publishing", () => {
		expect(yearStep(overview({}), 2027)).toBe("upload");
		expect(yearStep(overview({ uploads: all }), 2027)).toBe("tree");
		expect(
			yearStep(
				overview({ uploads: all, editions: draft, jobs: [both[1]] }),
				2027,
			),
		).toBe("rates");
		expect(
			yearStep(overview({ uploads: all, editions: draft, jobs: both }), 2027),
		).toBe("publish");
	});

	it("asks for files again when the rates have none", () => {
		const uploads = [upload(1, "tree")];
		expect(yearStep(overview({ uploads, editions: draft }), 2027)).toBe(
			"upload",
		);
	});

	it("goes back for a file uploaded after its import", () => {
		const state = (files: string) =>
			overview({
				uploads: [upload(2, files, 5), ...all],
				editions: draft,
				jobs: both,
			});
		expect(yearStep(state("tree"), 2027)).toBe("tree");
		expect(yearStep(state("rates groups"), 2027)).toBe("rates");
	});

	it("wants the rates again after the tree was imported again", () => {
		const jobs = [imported(3, "tree", 4), ...both];
		expect(
			yearStep(overview({ uploads: all, editions: draft, jobs }), 2027),
		).toBe("rates");
	});

	it("stays with the job that is running", () => {
		const jobs = [job({ state: "running", kind: "tree", year: 2027 }), ...both];
		expect(
			yearStep(overview({ uploads: all, editions: draft, jobs }), 2027),
		).toBe("tree");
	});

	it("does not take another year's files for a new year", () => {
		expect(yearStep(overview({ uploads: all, jobs: both }), 2028)).toBe(
			"upload",
		);
		const editions = [edition(2028, "draft"), ...draft];
		expect(
			yearStep(overview({ uploads: all, editions, jobs: both }), 2028),
		).toBe("upload");
	});
});
