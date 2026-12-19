import { describe, expect, it } from "vitest";
import { accountClient } from "./account";
import { TOKEN_KEY } from "./auth";

function setup(status: number, body?: object) {
	const requests: Request[] = [];
	const stored = new Map([[TOKEN_KEY, "jeton"]]);
	const client = accountClient({
		baseUrl: "http://site",
		fetch: async (request) => {
			requests.push(request);
			return status === 204
				? new Response(null, { status })
				: Response.json(body ?? {}, { status });
		},
		storage: {
			getItem: (key) => stored.get(key) ?? null,
			removeItem: (key) => stored.delete(key),
		},
	});
	return { client, requests, stored };
}

describe("accountClient", () => {
	it("sends the password with the Oturum token", async () => {
		const { client, requests, stored } = setup(200, { email: "a@b.c" });

		const result = await client.download("parola");

		expect(result).toEqual({ status: "ok", data: { email: "a@b.c" } });
		expect(requests[0].headers.get("X-Session-Token")).toBe("jeton");
		expect(await requests[0].json()).toEqual({ password: "parola" });
		expect(stored.has(TOKEN_KEY)).toBe(true);
	});

	it("forgets the token once the Hesap is deleted", async () => {
		const { client, stored } = setup(204);

		expect((await client.remove("parola")).status).toBe("ok");
		expect(stored.has(TOKEN_KEY)).toBe(false);
	});

	it.each([
		[403, "wrong_password"],
		[429, "rate_limited"],
	])("keeps the token and tells why on %i", async (status, code) => {
		const { client, stored } = setup(status, { code, message: "Olmadı." });

		expect(await client.remove("parola")).toEqual({
			status: "refused",
			message: "Olmadı.",
		});
		expect(stored.has(TOKEN_KEY)).toBe(true);
	});
});
