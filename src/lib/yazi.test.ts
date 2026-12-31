import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";
import {
	content,
	coverProblem,
	formatDay,
	insertAt,
	listParams,
	MAX_UPLOAD_BYTES,
	markdownFor,
	parseColumns,
	parseYaziSearch,
	payload,
	savable,
	sourceUrlProblem,
	type Upload,
	uploadProblem,
	type YaziValues,
	yaziClient,
} from "./yazi";

const values: YaziValues = {
	title: "Başlık",
	summary: "",
	body: "Metin",
	cover_image: "",
	source_url: "",
	codes: ["01"],
	slug: "baslik",
};

describe("payload", () => {
	it("leaves the slug to the server unless it was changed", () => {
		expect(payload(values, "baslik")).not.toHaveProperty("slug");
		expect(payload({ ...values, slug: "" }, "baslik").slug).toBe("");
	});
});

describe("validation", () => {
	it.each([
		"javascript:alert(1)",
		"https://",
		"example.com",
	])("refuses the source %j", (url) => {
		expect(sourceUrlProblem(url)).toBe(messages.yazi.problems.url);
		expect(savable({ ...values, source_url: url })).toBe(false);
	});

	it("takes only an uploaded picture as a cover", () => {
		const name = "0123456789abcdef0123456789abcdef";
		expect(coverProblem("")).toBeUndefined();
		expect(coverProblem(`/media/${name}.png`)).toBeUndefined();
		expect(coverProblem(`/media/${name}.webp`)).toBeUndefined();
		// The CSP would not load it, or it is not a picture.
		for (const path of [
			"https://example.com/a.png",
			"//example.com/a.png",
			"/media/a.png",
			`/media/${name}.pdf`,
			`/media/${name}.svg`,
			`/media/../${name}.png`,
			"/elsewhere.png",
		]) {
			expect(coverProblem(path)).toBe(messages.yazi.problems.cover);
		}
	});

	it("refuses a file over 10 MB before sending it", () => {
		const big = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], "a.pdf");
		expect(uploadProblem(big)).toBe(messages.yazi.upload.tooLarge);
		expect(uploadProblem(new File(["x"], "a.pdf"))).toBeUndefined();
	});

	it("needs a title", () => {
		expect(savable(values)).toBe(true);
		expect(savable({ ...values, title: " " })).toBe(false);
	});
});

describe("text for an upload", () => {
	const picture = { url: "/media/a.png", image: true } as Upload;
	const pdf = { url: "/media/a.pdf", image: false } as Upload;

	it("is a picture or a link, named after the file", () => {
		expect(markdownFor(picture, "Kapak [1].png")).toBe(
			"![Kapak 1](/media/a.png)",
		);
		expect(markdownFor(pdf, "Tebliğ.pdf")).toBe("[Tebliğ](/media/a.pdf)");
		expect(markdownFor(pdf, "(.pdf")).toBe("[(.pdf](/media/a.pdf)");
	});

	it("goes in as a paragraph of its own", () => {
		expect(insertAt("", 0, "X")).toEqual({ text: "X", caret: 1 });
		expect(insertAt("ab", 1, "X").text).toBe("a\n\nX\n\nb");
		expect(insertAt("a\n", 2, "X").text).toBe("a\n\nX");
		expect(insertAt("a\n\nb", 3, "X").text).toBe("a\n\nX\n\nb");
	});
});

function answer(status: number, body: unknown) {
	const fetch = vi.fn(async (_request: Request) =>
		Response.json(body, { status }),
	);
	const client = yaziClient({
		baseUrl: "http://site",
		fetch,
		storage: { getItem: (key) => (key === TOKEN_KEY ? "t1" : null) },
	});
	return { client, fetch };
}

describe("formatDay", () => {
	it("shows the date itself", () => {
		expect(formatDay("2030-11-05")).toContain("2030");
		expect(formatDay("2030-11-05")).toContain("5");
		expect(formatDay(null)).toBe("—");
	});
});

describe("yaziClient", () => {
	it("saves with the Oturum token", async () => {
		const { client, fetch } = answer(200, { id: 3 });

		expect(await client.save(3, content(values))).toEqual({ id: 3 });
		const request = fetch.mock.calls[0][0];
		expect(request.method).toBe("PUT");
		expect(request.url).toBe("http://site/api/v1/yonetim/yazilar/3/");
		expect(request.headers.get("x-session-token")).toBe("t1");
	});

	it("uploads as multipart with the Oturum token", async () => {
		const reply = { url: "/media/a.png", image: true };
		const { client, fetch } = answer(201, reply);

		const file = new File(["x"], "a.png", { type: "image/png" });
		expect(await client.upload(file)).toEqual(reply);
		const request = fetch.mock.calls[0][0];
		expect(request.method).toBe("POST");
		expect(request.url).toBe("http://site/api/v1/yonetim/dosyalar/");
		expect(request.headers.get("x-session-token")).toBe("t1");
		expect(request.headers.get("content-type")).toMatch(
			/^multipart\/form-data/,
		);
		expect((await request.formData()).get("file")).toBeInstanceOf(File);
	});

	it("asks for the suggestions from the Resmî Gazete apart", async () => {
		const { client, fetch } = answer(200, { count: 0, results: [] });

		await client.list(listParams({ sayfa: 2, kaynak: "gazette" }));
		await client.list(listParams({}));
		expect(fetch.mock.calls[0][0].url).toBe(
			"http://site/api/v1/yonetim/yazilar/?page=2&page_size=10&source=gazette&sort=saved_at&order=desc",
		);
		expect(fetch.mock.calls[1][0].url).toBe(
			"http://site/api/v1/yonetim/yazilar/?page=1&page_size=10&sort=saved_at&order=desc",
		);
	});

	it.each([
		[409, { code: "slug_taken", message: "Kullanılıyor." }, "Kullanılıyor."],
		[
			422,
			{ code: "validation_error", details: [{ msg: "Value error, Hatalı." }] },
			"Hatalı.",
		],
		[
			422,
			{ message: "Geçersiz.", details: [{ msg: "List should have..." }] },
			"Geçersiz.",
		],
		[404, { code: "not_found", message: "x" }, messages.yazi.noAccess],
		[500, {}, messages.yazi.failed],
	])("tells why on a %i", async (status, body, message) => {
		const { client } = answer(status, body);

		await expect(client.get(1)).rejects.toMatchObject({ status, message });
	});
});

describe("the list's address", () => {
	it("leaves the defaults out", () => {
		expect(
			parseYaziSearch({ sirala: "saved_at", sayfa: 1, boyut: 10, q: " " }),
		).toEqual({});
		expect(listParams({})).toMatchObject({
			page: 1,
			page_size: 10,
			sort: "saved_at",
			order: "desc",
		});
	});

	it("keeps what is allowed", () => {
		const search = {
			kaynak: "gazette",
			durum: "changed",
			q: 8471,
			sirala: "saved_at",
			yon: "asc",
			sayfa: 3,
			boyut: 50,
		};
		expect(parseYaziSearch(search)).toEqual({ ...search, q: "8471" });
	});

	it("drops what is not", () => {
		expect(
			parseYaziSearch({
				kaynak: "x",
				durum: "x",
				sirala: "body",
				yon: "up",
				sayfa: "-1",
				boyut: 1000,
				q: {},
			}),
		).toEqual({});
	});
});

describe("the chosen columns", () => {
	const defaults = {
		published: true,
		gazette_date: true,
		published_at: false,
		updated_at: false,
		saved_at: true,
	};

	it.each([
		null,
		"",
		"null",
		"{",
		'{"published":"no"}',
	])("are the defaults for %j", (stored) => {
		expect(parseColumns(stored)).toEqual(defaults);
	});

	it("are what was stored", () => {
		expect(parseColumns('{"updated_at":true,"title":false}')).toEqual({
			...defaults,
			updated_at: true,
		});
	});
});
