import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { favoritesClient } from "./me";

type Reply = { status: number; body?: unknown };

function setup(replies: Reply[], token: string | null = "t1") {
	const fetch = vi.fn(async (_request: Request) => {
		const reply = replies.shift();
		if (!reply) throw new Error("no more replies");
		return new Response(
			reply.body === undefined ? null : JSON.stringify(reply.body),
			{
				status: reply.status,
				headers: { "Content-Type": "application/json" },
			},
		);
	});
	const client = favoritesClient({
		baseUrl: "http://site.test",
		fetch,
		storage: { getItem: (key) => (key === TOKEN_KEY ? token : null) },
	});
	const sent = (call: number) => {
		const [request] = fetch.mock.calls[call];
		return {
			url: request.url.replace("http://site.test", ""),
			method: request.method,
			token: request.headers.get("x-session-token"),
		};
	};
	return { client, fetch, sent };
}

const record = (code: string) => ({
	code,
	saved_at: "2026-01-01T00:00:00Z",
	name: `Ad ${code}`,
	level: "heading",
	found: true,
});

const page = (codes: string[], count = codes.length) => ({
	status: 200,
	body: {
		edition: 2026,
		count,
		page: 1,
		page_size: 20,
		missing_count: 0,
		results: codes.map(record),
	},
});

describe("favoritesClient", () => {
	it("sends the Oturum token with each request", async () => {
		const { client, sent } = setup([page(["0101"])]);

		const result = await client.list(2);

		expect(result).toMatchObject({ status: "ok", data: { edition: 2026 } });
		expect(sent(0)).toEqual({
			url: "/api/v1/me/favorites/?page=2",
			method: "GET",
			token: "t1",
		});
	});

	it("asks nothing without a token", async () => {
		const { client, fetch } = setup([], null);

		expect(await client.list(1)).toEqual({ status: "anonymous" });
		expect(await client.add("01")).toEqual({ status: "anonymous" });
		expect(await client.remove("01")).toEqual({ status: "anonymous" });
		expect(fetch).not.toHaveBeenCalled();
	});

	it("collects the Kods of every page", async () => {
		const first = Array.from({ length: 20 }, (_, i) => String(1000 + i));
		const { client, sent } = setup([page(first, 21), page(["0101"], 21)]);

		const result = await client.codes();

		expect(result).toEqual({ status: "ok", data: [...first, "0101"] });
		expect(sent(1).url).toBe("/api/v1/me/favorites/?page=2");
	});

	it("adds and removes a Kod", async () => {
		const { client, sent } = setup([
			{ status: 200, body: record("0101") },
			{ status: 204 },
		]);

		expect((await client.add("0101")).status).toBe("ok");
		expect((await client.remove("0101")).status).toBe("ok");
		expect([sent(0).method, sent(0).url]).toEqual([
			"PUT",
			"/api/v1/me/favorites/0101/",
		]);
		expect([sent(1).method, sent(1).url]).toEqual([
			"DELETE",
			"/api/v1/me/favorites/0101/",
		]);
	});

	it("passes on the server's words about a limit", async () => {
		const message = "En çok 200 Favori kaydedebilirsiniz.";
		const { client } = setup([
			{ status: 422, body: { code: "limit_reached", message } },
		]);

		expect(await client.add("0101")).toEqual({ status: "limit", message });
	});

	it("tells an ended Oturum and a failure apart", async () => {
		const { client } = setup([
			{ status: 401, body: { code: "not_authenticated" } },
			{ status: 500 },
		]);

		expect(await client.list(1)).toEqual({ status: "anonymous" });
		expect(await client.list(1)).toEqual({ status: "error" });
		// The network is down.
		expect(await client.list(1)).toEqual({ status: "error" });
	});
});
