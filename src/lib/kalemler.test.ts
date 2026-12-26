import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import {
	changes,
	correctionText,
	editNote,
	formValues,
	type Item,
	itemName,
	kalemlerClient,
	keyOf,
	limitProblem,
	listParams,
	nameProblem,
	needsCode,
	parseLimit,
	parseListSearch,
	type RateRow,
	type RateValues,
	rateProblem,
	rateValues,
	UNITS,
} from "./kalemler";
import { messages } from "./messages";

const rate = (group: string, extra: Partial<RateRow>): RateRow => ({
	group,
	group_name: group,
	calculable: null,
	rate: null,
	raw: null,
	emy_rate: null,
	by_hand: false,
	...extra,
});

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
	is_current: true,
	rates: [
		rate("DU", { calculable: true, rate: "10" }),
		rate("AB", { calculable: true, rate: "0" }),
		rate("EAGU", {}),
	],
	by_hand: { name: false, description: false, unit: false, legal_limit: false },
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
		const typed = { ...formValues(item()), description: "Yeni." };
		expect(changes({ ...typed, name: heading.name }, heading)).toEqual({
			description: "Yeni.",
		});
	});
});

/** The form of `item()` with one group's rate typed over. */
const typedRate = (group: string, typed: Partial<RateValues>) => ({
	rates: formValues(item()).rates.map((row) =>
		row.group === group ? { ...row, ...typed } : row,
	),
});

describe("names and rates", () => {
	const row = (group: string) =>
		item().rates?.find((each) => each.group === group) as RateRow;
	const problem = (group: string, typed: Partial<RateValues>) =>
		rateProblem({ ...rateValues(row(group)), ...typed }, row(group));
	const t = messages.kalemler;

	it("sends a new name, trimmed, and never an empty one", () => {
		expect(edited({ name: " Atlar " })).toEqual({ name: "Atlar" });
		expect(edited({ name: `${item().name}  ` })).toEqual({});
		expect(edited({ name: "  " })).toEqual({});
		expect(nameProblem("  ")).toBe(t.nameRequired);
	});

	it("sends only the groups that changed, with a point", () => {
		expect(edited(typedRate("DU", { rate: "7,5", emy_rate: "2" }))).toEqual({
			rates: [{ group: "DU", rate: "7.5", raw: "", emy_rate: "2" }],
		});
		expect(edited(typedRate("AB", { rate: "", raw: " T1 + 3 " }))).toEqual({
			rates: [{ group: "AB", rate: "", raw: "T1 + 3", emy_rate: "" }],
		});
		expect(edited(typedRate("DU", { rate: "10,0" }))).toEqual({});
	});

	it("removes a rate when all is cleared, but never DU's", () => {
		expect(edited(typedRate("AB", { rate: "" }))).toEqual({
			rates: [{ group: "AB", rate: "", raw: "", emy_rate: "" }],
		});
		expect(edited(typedRate("DU", { rate: "" }))).toEqual({});
		expect(problem("DU", { rate: "" })).toBe(t.generalRequired);
	});

	it("says why a rate cannot be saved", () => {
		expect(problem("DU", { rate: "101" })).toBe(t.percentProblem);
		expect(problem("DU", { raw: "x" })).toBe(t.rateAndText);
		expect(problem("AB", { rate: "", emy_rate: "1" })).toBe(t.emyAlone);
		// A group without a rate has nothing wrong with it.
		expect(problem("EAGU", {})).toBeUndefined();
	});

	it("asks for a code only for a name or rate of the Geçerli Sürüm", () => {
		expect(needsCode({ name: "x" }, item())).toBe(true);
		expect(needsCode({ rates: [] }, item())).toBe(true);
		expect(needsCode({ unit: "Adet" }, item())).toBe(false);
		expect(needsCode({ name: "x" }, item({ is_current: false }))).toBe(false);
	});

	it("writes the history's values the Turkish way", () => {
		expect(correctionText("rate", "%7.5, EMY %2")).toBe("%7,5, EMY %2");
		expect(correctionText("rate", "en çok 12.5")).toBe("en çok 12.5");
		expect(correctionText("name", "")).toBe(t.empty);
	});
});

describe("editNote", () => {
	const at = "2026-12-20T10:00:00Z";
	const byHand = {
		name: false,
		description: true,
		unit: false,
		legal_limit: false,
	};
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
	it("searches the whole edition, a page at a time", () => {
		expect(listParams(2026, { q: "at", acik: "b1" })).toEqual({
			edition: 2026,
			page: 1,
			q: "at",
		});
		expect(listParams(2026, { q: "at", sayfa: 2 }).page).toBe(2);
	});

	it("reads the address, where a Kod may look like a number", () => {
		expect(
			parseListSearch({ yil: 2027, q: 8471, acik: "b16_84", sayfa: 3 }),
		).toEqual({ yil: 2027, q: "8471", acik: "b16_84", sayfa: 3 });
		expect(
			parseListSearch({ yil: "x", q: " ", acik: "../a", sayfa: 1 }),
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

		await api.list(2026, { q: "at" });

		const sent = fetch.mock.calls[0][0];
		expect(sent.url).toBe(`${root}?edition=2026&page=1&q=at`);
		expect(sent.headers.get("x-session-token")).toBe("t1");
	});

	it.each([
		[null, ""],
		["b3", "?parent_section=3"],
		["0101", "?parent_code=0101"],
	])("reads the branch under %s", async (key, query) => {
		const { api, fetch } = client(200, { rows: [] });

		await api.tree(2026, key);

		expect(fetch.mock.calls[0][0].url).toBe(`${root}2026/agac/${query}`);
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
