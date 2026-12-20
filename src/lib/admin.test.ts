import { describe, expect, it, vi } from "vitest";
import { yonetici } from "./admin";
import { TOKEN_KEY } from "./auth";

function ask(status: number, token: string | null = "t1") {
	const fetch = vi.fn(async (_request: Request) =>
		Response.json(status === 200 ? { email: "y@example.com" } : {}, {
			status,
		}),
	);
	const storage = {
		getItem: (key: string) => (key === TOKEN_KEY ? token : null),
	};
	const result = yonetici({ baseUrl: "http://site", fetch, storage });
	return { result, fetch };
}

describe("yonetici", () => {
	it("names the Yönetici, with the Oturum token", async () => {
		const { result, fetch } = ask(200);

		expect(await result).toEqual({ email: "y@example.com" });
		const request = fetch.mock.calls[0][0];
		expect(request.url).toBe("http://site/api/v1/yonetim/oturum/");
		expect(request.headers.get("x-session-token")).toBe("t1");
	});

	it("is nobody on a 404 or without a token", async () => {
		expect(await ask(404).result).toBeNull();
		const { result, fetch } = ask(200, null);
		expect(await result).toBeNull();
		expect(fetch).not.toHaveBeenCalled();
	});

	it("does not take a failure for a no", async () => {
		await expect(ask(500).result).rejects.toThrow();
	});
});
