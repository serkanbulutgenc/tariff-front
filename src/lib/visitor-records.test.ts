import { describe, expect, it } from "vitest";
import { visitorRecords } from "./visitor-records";

const visits = [
	{ code: "0101", name: "Canlı atlar, eşekler:" },
	{ code: "010121000000", name: "Damızlıklar" },
];

const json = (status: number, body: unknown) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json" },
	});

/** The 2027 edition, without the horse; `replies` stand in for single paths. */
function setup(replies: Record<string, () => Response> = {}) {
	const asked: string[] = [];
	const fetch = async (request: Request) => {
		const { pathname } = new URL(request.url);
		asked.push(`${request.method} ${pathname}`);
		const reply = replies[pathname];
		if (reply) return reply();
		if (pathname === "/api/v1/meta/") return json(200, { edition: 2027 });
		if (pathname === "/api/v1/nodes/0101/") {
			return json(200, { name: "Atlar ve eşekler:" });
		}
		return json(404, { code: "node_not_found", message: "Kod bulunamadı." });
	};
	const check = () =>
		visitorRecords({ baseUrl: "http://site.test", fetch }, visits);
	return { asked, check };
}

describe("visitorRecords", () => {
	it("marks a Kod the current edition lacks and keeps its stored name", async () => {
		const { check } = setup();
		expect(await check()).toEqual({
			edition: 2027,
			missing: 1,
			records: [
				{ code: "0101", name: "Atlar ve eşekler:", found: true },
				{ code: "010121000000", name: "Damızlıklar", found: false },
			],
		});
	});

	it("only reads, one Kod at a time: the list is never sent", async () => {
		const { asked, check } = setup();
		await check();
		expect(asked.sort()).toEqual([
			"GET /api/v1/meta/",
			"GET /api/v1/nodes/0101/",
			"GET /api/v1/nodes/010121000000/",
		]);
	});

	it.each([
		["the server failed", () => json(500, {})],
		["another 404 answered", () => json(404, { code: "not_found" })],
		[
			"the network is down",
			() => {
				throw new TypeError("offline");
			},
		],
	])("does not call a Kod missing when %s", async (_, reply) => {
		const { check } = setup({ "/api/v1/nodes/010121000000/": reply });
		const checked = await check();
		expect(checked?.missing).toBe(0);
		expect(checked?.records[1]).toEqual({ ...visits[1], found: true });
	});

	it("says nothing while the edition is unknown", async () => {
		const { check } = setup({
			"/api/v1/meta/": () => json(503, { code: "data_unavailable" }),
		});
		expect(await check()).toBeNull();
	});
});
