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

/** A page of the 2027 index, which lacks the horse; two nodes a page. */
const indexPage = (page: number, edition = 2027) =>
	json(200, {
		edition,
		count: 3,
		page,
		page_size: 2,
		results: page === 1 ? [{ code: "01" }, { code: "0101" }] : [{ code: "02" }],
	});

function setup(reply = (page: number) => indexPage(page)) {
	const asked: string[] = [];
	const fetch = async (request: Request) => {
		const url = new URL(request.url);
		asked.push(`${request.method} ${url.pathname}${url.search}`);
		return reply(Number(url.searchParams.get("page")));
	};
	const check = () =>
		visitorRecords({ baseUrl: "http://site.test", fetch }, visits);
	return { asked, check };
}

describe("visitorRecords", () => {
	it("marks a Kod the current edition lacks, under its stored name", async () => {
		const { check } = setup();
		expect(await check()).toEqual({
			edition: 2027,
			missing: 1,
			records: [
				{ ...visits[0], found: true },
				{ ...visits[1], found: false },
			],
		});
	});

	it("asks for the whole index, saying nothing of the visits", async () => {
		const { asked, check } = setup();
		await check();
		expect(asked).toEqual([
			"GET /api/v1/nodes/index/?page=1&page_size=5000",
			"GET /api/v1/nodes/index/?page=2&page_size=5000",
		]);
	});

	it.each([
		["a page fails", () => json(500, {})],
		["no edition is published", () => json(503, { code: "data_unavailable" })],
		["a new edition is published meanwhile", () => indexPage(2, 2028)],
		[
			"the network is down",
			() => {
				throw new TypeError("offline");
			},
		],
	])("claims nothing when %s", async (_, second) => {
		const { check } = setup((page) => (page === 1 ? indexPage(1) : second()));
		expect(await check()).toBeNull();
	});
});
