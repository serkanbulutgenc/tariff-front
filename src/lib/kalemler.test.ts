import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import {
	changes,
	editNote,
	formValues,
	type Item,
	itemName,
	kalemlerClient,
	keyOf,
	limitProblem,
	listParams,
	parseLimit,
	parseListSearch,
	UNITS,
} from "./kalemler";
import { messages } from "./messages";

const item = (extra: Partial<Item> = {}): Item => ({
	level: "gtip",
	code: "010121000000",
	section_no: null,
	name: "Saf kan damızlık olanlar",
	is_leaf: true,
	has_description: true,
	unit: "Adet",
	legal_limit: "12.5",
	edited_at: null,
	edition: 2026,
	editable: true,
	ancestors: [],
	description: "Atlar.",
	by_hand: { description: false, unit: false, legal_limit: false },
	edited_by: null,
	...extra,
});

const edited = (extra: Partial<ReturnType<typeof formValues>>, of = item()) =>
	changes({ ...formValues(of), ...extra }, of);

describe("changes", () => {
	it("is empty for an untouched form", () => {
		expect(edited({})).toEqual({});
		const blank = item({ description: null, unit: null, legal_limit: null });
		expect(edited({}, blank)).toEqual({});
	});

	it("holds only the field that changed", () => {
		expect(edited({ unit: "Çift" })).toEqual({ unit: "Çift" });
		expect(edited({ description: "Atlar ve eşekler." })).toEqual({
			description: "Atlar ve eşekler.",
		});
		expect(edited({ legal_limit: " 20,25 " })).toEqual({
			legal_limit: "20.25",
		});
	});

	it("clears a field with null, never with empty text", () => {
		expect(edited({ description: " \n", unit: "", legal_limit: "" })).toEqual({
			description: null,
			unit: null,
			legal_limit: null,
		});
	});

	it("takes 0 and Birim yok as values", () => {
		const blank = item({ unit: null, legal_limit: null });
		expect(edited({ unit: "Birim yok", legal_limit: "0" }, blank)).toEqual({
			unit: "Birim yok",
			legal_limit: "0",
		});
		expect(edited({ legal_limit: "" }, item({ legal_limit: "0" }))).toEqual({
			legal_limit: null,
		});
	});

	it("does not take another way of writing the same for a change", () => {
		expect(edited({ legal_limit: "12,50" })).toEqual({});
		expect(edited({ description: "Atlar.\r\n" })).toEqual({});
	});

	it("leaves out a limit that is not one", () => {
		expect(edited({ legal_limit: "%12" })).toEqual({});
	});

	it("never sends unit or limit for anything but a GTİP", () => {
		const heading = item({ level: "heading", unit: null, legal_limit: null });
		expect(
			changes(
				{ description: "Yeni.", unit: "Adet", legal_limit: "5" },
				heading,
			),
		).toEqual({ description: "Yeni." });
	});
});

describe("editNote", () => {
	const at = "2026-12-20T10:00:00Z";
	const byHand = { description: true, unit: false, legal_limit: false };
	const t = messages.kalemler;

	it("says who and when, also when the Hesap is gone", () => {
		expect(
			editNote(item({ edited_at: at, edited_by: "a@example.com" })),
		).toContain(`${t.lastEdit}: a@example.com, `);
		expect(editNote(item({ edited_at: at }))).toContain(t.goneAccount);
	});

	it("tells a correction carried over from one never made", () => {
		expect(editNote(item({ by_hand: byHand }))).toBe(t.carriedOver);
		expect(editNote(item())).toBe(t.neverEdited);
	});
});

describe("parseLimit", () => {
	it.each([
		["12,5", "12.5"],
		["12.5", "12.5"],
		["0", "0"],
		["999,999", "999.999"],
		["", null],
		["  ", null],
	])("reads %j as %j", (typed, limit) => {
		expect(parseLimit(typed)).toBe(limit);
		expect(limitProblem(typed)).toBeUndefined();
	});

	it.each([
		"-1",
		"1000",
		"1,2345",
		"1.234,5",
		"abc",
		"%5",
		",5",
	])("refuses %j", (typed) => {
		expect(parseLimit(typed)).toBeUndefined();
		expect(limitProblem(typed)).toBe(messages.kalemler.limitProblem);
	});
});

describe("list", () => {
	it("starts the tree at the Bölümler", () => {
		expect(listParams(2026, {})).toEqual({
			edition: 2026,
			page: 1,
			level: "section",
		});
	});

	it("lists what is under a Bölüm or a Kod", () => {
		expect(listParams(2026, { ust: "b10" })).toEqual({
			edition: 2026,
			page: 1,
			parent_section: 10,
		});
		expect(listParams(2026, { ust: "10", sayfa: 2 })).toEqual({
			edition: 2026,
			page: 2,
			parent_code: "10",
		});
	});

	it("searches and filters the whole edition", () => {
		expect(listParams(2026, { q: "at", bos: "unit", ust: "01" })).toEqual({
			edition: 2026,
			page: 1,
			q: "at",
			empty: "unit",
		});
	});

	it("reads the address, where a Kod may look like a number", () => {
		expect(
			parseListSearch({ yil: 2027, q: 8471, ust: 10, sayfa: 3, bos: "unit" }),
		).toEqual({ yil: 2027, q: "8471", ust: "10", sayfa: 3, bos: "unit" });
		expect(
			parseListSearch({ yil: "x", q: " ", ust: "../a", sayfa: 1, bos: "kod" }),
		).toEqual({});
	});

	it("tells a Bölüm from a Fasıl, and titles their names", () => {
		expect(keyOf({ code: null, section_no: 10 })).toBe("b10");
		expect(keyOf({ code: "10", section_no: null })).toBe("10");
		expect(itemName({ code: null, name: "CANLI HAYVANLAR" })).toBe(
			"Canlı Hayvanlar",
		);
		expect(itemName({ code: "0101", name: "Atlar" })).toBe("Atlar");
	});

	it("offers the closed list of units", () => {
		expect(UNITS).toHaveLength(32);
		expect(UNITS).toContain("Birim yok");
	});
});

function client(status: number, body: object = {}) {
	const fetch = vi.fn(async (_request: Request) =>
		Response.json(body, { status }),
	);
	const storage = {
		getItem: (key: string) => (key === TOKEN_KEY ? "t1" : null),
	};
	return {
		api: kalemlerClient({ baseUrl: "http://site", fetch, storage }),
		fetch,
	};
}

const root = "http://site/api/v1/yonetim/tarife/kalemler/";

describe("kalemlerClient", () => {
	it("asks for a page of items with the token", async () => {
		const { api, fetch } = client(200, { results: [] });

		await api.list(2026, { bos: "legal_limit" });

		const sent = fetch.mock.calls[0][0];
		expect(sent.url).toBe(`${root}?edition=2026&page=1&empty=legal_limit`);
		expect(sent.headers.get("x-session-token")).toBe("t1");
	});

	it.each([
		["b3", "2026/bolum/3/"],
		["03", "2026/kod/03/"],
	])("reads and patches %s", async (key, path) => {
		const { api, fetch } = client(200, {});

		await api.get(2026, key);
		await api.update(2026, key, { description: null });

		expect(fetch.mock.calls[0][0].url).toBe(root + path);
		const sent = fetch.mock.calls[1][0];
		expect(sent.method).toBe("PATCH");
		expect(sent.url).toBe(root + path);
		expect(await sent.json()).toEqual({ description: null });
	});

	it("tells why a read-only edition refuses", async () => {
		const { api } = client(409, {
			code: "edition_read_only",
			message: "Salt okunurdur.",
		});

		await expect(api.update(2025, "01", {})).rejects.toMatchObject({
			status: 409,
			message: "Salt okunurdur.",
		});
	});

	it("tells the API's own validation message", async () => {
		const { api } = client(422, {
			code: "validation_error",
			message: "Gönderilen bilgiler geçersiz.",
			details: [{ msg: "Value error, 0-999.999 arasında bir sayı girin." }],
		});

		await expect(api.update(2026, "01", {})).rejects.toThrow(
			/^0-999\.999 arasında/,
		);
	});

	it("says the Oturum is over on the guard's 404", async () => {
		const { api } = client(404, { code: "not_found", message: "Bulunamadı" });

		await expect(api.get(2026, "01")).rejects.toThrow(
			messages.kalemler.noAccess,
		);
	});

	it("does not pass on anything else the server says", async () => {
		const { api } = client(500, { code: "boom", message: "SELECT secret" });

		await expect(api.get(2026, "01")).rejects.toThrow(messages.kalemler.failed);
	});

	it("fails with something to tell when the network does", async () => {
		const api = kalemlerClient({
			baseUrl: "http://site",
			fetch: () => Promise.reject(new Error("offline")),
			storage: { getItem: () => null },
		});

		await expect(api.get(2026, "01")).rejects.toThrow(messages.kalemler.failed);
	});
});
