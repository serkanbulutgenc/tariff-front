import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";
import {
	formatSize,
	pollWhileActive,
	type TarifeJob,
	tarifeClient,
	wasTried,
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
