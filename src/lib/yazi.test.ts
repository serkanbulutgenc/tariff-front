import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";
import {
	content,
	coverProblem,
	payload,
	savable,
	sourceUrlProblem,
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

	it("takes a web address and a path on the site as a cover", () => {
		expect(coverProblem("")).toBeUndefined();
		expect(coverProblem("/media/a.png")).toBeUndefined();
		expect(coverProblem("https://example.com/a.png")).toBeUndefined();
		expect(coverProblem("//example.com/a.png")).toBeDefined();
	});

	it("needs a title", () => {
		expect(savable(values)).toBe(true);
		expect(savable({ ...values, title: " " })).toBe(false);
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

describe("yaziClient", () => {
	it("saves with the Oturum token", async () => {
		const { client, fetch } = answer(200, { id: 3 });

		expect(await client.save(3, content(values))).toEqual({ id: 3 });
		const request = fetch.mock.calls[0][0];
		expect(request.method).toBe("PUT");
		expect(request.url).toBe("http://site/api/v1/yonetim/yazilar/3/");
		expect(request.headers.get("x-session-token")).toBe("t1");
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
