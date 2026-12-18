import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { listsClient } from "./lists";

type Reply = { status: number; body?: unknown };

function setup(replies: Reply[]) {
	const fetch = vi.fn(async (_request: Request) => {
		const reply = replies.shift() as Reply;
		return new Response(
			reply.body === undefined ? null : JSON.stringify(reply.body),
			{
				status: reply.status,
				headers: { "Content-Type": "application/json" },
			},
		);
	});
	const client = listsClient({
		baseUrl: "http://site.test",
		fetch,
		storage: { getItem: (key) => (key === TOKEN_KEY ? "t1" : null) },
	});
	const sent = async (call: number) => {
		const [request] = fetch.mock.calls[call];
		const body = await request.text();
		return [
			request.method,
			request.url.replace("http://site.test/api/v1/me/lists/", ""),
			body ? JSON.parse(body) : undefined,
		];
	};
	return { client, sent };
}

describe("listsClient", () => {
	it("manages lists", async () => {
		const { client, sent } = setup([
			{ status: 200, body: { results: [] } },
			{ status: 201, body: { id: "a" } },
			{ status: 200, body: { id: "a" } },
			{ status: 204 },
		]);

		expect((await client.list(1)).status).toBe("ok");
		expect((await client.create("Atlar")).status).toBe("ok");
		expect((await client.rename("a", "Tay")).status).toBe("ok");
		expect((await client.remove("a")).status).toBe("ok");

		expect(await sent(0)).toEqual(["GET", "?page=1", undefined]);
		expect(await sent(1)).toEqual(["POST", "", { name: "Atlar" }]);
		expect(await sent(2)).toEqual(["PATCH", "a/", { name: "Tay" }]);
		expect(await sent(3)).toEqual(["DELETE", "a/", undefined]);
	});

	it("manages the entries of a list", async () => {
		const { client, sent } = setup([
			{ status: 200, body: { results: [] } },
			{ status: 200, body: { code: "0101" } },
			{ status: 200, body: { code: "0101" } },
			{ status: 204 },
		]);

		await client.entries("a", 2);
		await client.add("a", "0101");
		await client.change("a", "0101", { position: 0 });
		await client.removeEntry("a", "0101");

		expect(await sent(0)).toEqual(["GET", "a/entries/?page=2", undefined]);
		expect(await sent(1)).toEqual(["PUT", "a/entries/0101/", undefined]);
		expect(await sent(2)).toEqual([
			"PATCH",
			"a/entries/0101/",
			{ position: 0 },
		]);
		expect(await sent(3)).toEqual(["DELETE", "a/entries/0101/", undefined]);
	});

	it("passes on the server's words about a limit", async () => {
		const message = "En çok 20 Liste oluşturabilirsiniz.";
		const { client } = setup([
			{ status: 422, body: { code: "limit_reached", message } },
		]);

		expect(await client.create("x")).toEqual({ status: "limit", message });
	});
});
