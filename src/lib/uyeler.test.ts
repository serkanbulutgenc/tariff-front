import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";
import { uyeClient } from "./uyeler";

function client(status: number, body: object = {}) {
	const fetch = vi.fn(async (_request: Request) =>
		status === 204
			? new Response(null, { status })
			: Response.json(body, { status }),
	);
	const storage = {
		getItem: (key: string) => (key === TOKEN_KEY ? "t1" : null),
	};
	return { api: uyeClient({ baseUrl: "http://site", fetch, storage }), fetch };
}

const request = (fetch: ReturnType<typeof client>["fetch"]) =>
	fetch.mock.calls[0][0];

describe("uyeClient", () => {
	it("searches with the term in the body, not the URL", async () => {
		const { api, fetch } = client(200, { count: 0, results: [] });

		await api.search("uye@example.com", 2);

		expect(request(fetch).method).toBe("POST");
		expect(request(fetch).url).toBe(
			"http://site/api/v1/yonetim/uyeler/search/",
		);
		expect(request(fetch).headers.get("x-session-token")).toBe("t1");
		expect(await request(fetch).json()).toEqual({
			q: "uye@example.com",
			page: 2,
		});
	});

	it.each([
		["disable", "POST", "7/disable/"],
		["enable", "POST", "7/enable/"],
		["remove", "DELETE", "7/"],
	] as const)("sends %s for one Üye", async (action, method, path) => {
		const { api, fetch } = client(action === "remove" ? 204 : 200);

		await api[action](7);

		expect(request(fetch).method).toBe(method);
		expect(request(fetch).url).toBe(
			`http://site/api/v1/yonetim/uyeler/${path}`,
		);
	});

	it("says why something was not done", async () => {
		const gone = { code: "uye_not_found", message: "Üye bulunamadı." };

		await expect(client(404, gone).api.remove(7)).rejects.toThrow(
			"Üye bulunamadı.",
		);
		await expect(
			client(404, { code: "not_found" }).api.remove(7),
		).rejects.toThrow(messages.uyeler.noAccess);
		await expect(client(500).api.remove(7)).rejects.toThrow(
			messages.uyeler.failed,
		);
	});
});
