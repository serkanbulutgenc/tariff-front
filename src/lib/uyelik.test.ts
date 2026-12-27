import { describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";
import {
	foldName,
	type GroupMembers,
	memberChanges,
	memberValues,
	parseUyelikSearch,
	uyelikClient,
} from "./uyelik";

const group: GroupMembers = {
	edition: 2026,
	editable: true,
	is_current: true,
	code: "AB",
	name: "AB/BK",
	description: "",
	members: [
		{ country: "DE", name: "Almanya", note: "", by_hand: false },
		{ country: "CN", name: "Çin", note: "eski", by_hand: true },
	],
};

describe("memberChanges", () => {
	const values = () => memberValues(group);

	it("sends nothing for an untouched list", () => {
		expect(memberChanges(values(), group)).toEqual([]);
	});

	it("sends an addition, a removal and a note, and only those", () => {
		const [de, cn] = values();
		const changed = [
			{ ...de, member: false },
			{ ...cn, note: " yeni " },
			{ country: "IT", name: "İtalya", member: true, note: "" },
		];

		expect(memberChanges(changed, group)).toEqual([
			{ country: "DE", member: false, note: "" },
			{ country: "CN", member: true, note: "yeni" },
			{ country: "IT", member: true, note: "" },
		]);
	});

	it("ignores space around a note", () => {
		const [de, cn] = values();

		expect(memberChanges([de, { ...cn, note: "eski " }], group)).toEqual([]);
	});
});

describe("foldName", () => {
	it("finds Turkish names typed without their marks", () => {
		expect(foldName("Çin")).toBe("cin");
		expect(foldName("İrlanda")).toBe("irlanda");
		expect(foldName("Işık")).toBe("isik");
	});
});

describe("parseUyelikSearch", () => {
	it("keeps a year and a group, a code of digits too", () => {
		expect(parseUyelikSearch({ yil: "2026", grup: 1 })).toEqual({
			yil: 2026,
			grup: "1",
		});
		expect(parseUyelikSearch({ yil: "x", grup: "" })).toEqual({});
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
		api: uyelikClient({ baseUrl: "http://site", fetch, storage }),
		fetch,
	};
}

describe("uyelikClient", () => {
	it("names the group in the query, whatever its code holds", async () => {
		const { api, fetch } = client(200, group);

		await api.update(2026, "ÖTDÜ/1", { members: [], totp: "123456" });

		const request = fetch.mock.calls[0][0];
		expect(request.method).toBe("PATCH");
		expect(new URL(request.url).pathname).toBe(
			"/api/v1/yonetim/tarife/uyelik/2026/grup/",
		);
		expect(new URL(request.url).searchParams.get("group")).toBe("ÖTDÜ/1");
		expect(request.headers.get("x-session-token")).toBe("t1");
		expect(await request.json()).toEqual({ members: [], totp: "123456" });
	});

	it("says why something was not done", async () => {
		const bad = { code: "bad_code", message: "Kod geçersiz." };

		await expect(client(422, bad).api.group(2026, "AB")).rejects.toThrow(
			"Kod geçersiz.",
		);
		await expect(
			client(404, { code: "not_found" }).api.overview(2026),
		).rejects.toThrow(messages.kalemler.noAccess);
		await expect(client(500).api.overview(2026)).rejects.toThrow(
			messages.kalemler.failed,
		);
	});
});
