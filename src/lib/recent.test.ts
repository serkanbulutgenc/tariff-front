import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TOKEN_KEY } from "./auth";
import { recents, VISITOR_KEY } from "./recent";

function fakeStorage() {
	const items = new Map<string, string>();
	return {
		items,
		getItem: (key: string) => items.get(key) ?? null,
		setItem: vi.fn((key: string, value: string) => {
			items.set(key, value);
		}),
		removeItem: (key: string) => {
			items.delete(key);
		},
	};
}

type Sent = {
	method: string;
	token: string | null;
	codes?: string[];
	keepalive: boolean;
};

function setup({ keepVisitorList = true } = {}) {
	const storage = fakeStorage();
	const sent: Sent[] = [];
	/** The statuses of the next replies; then 204. 0: the network is down. */
	const statuses: number[] = [];
	const fetch = vi.fn(async (request: Request) => {
		sent.push({
			method: request.method,
			token: request.headers.get("x-session-token"),
			codes:
				request.method === "POST" ? (await request.json()).codes : undefined,
			keepalive: request.keepalive,
		});
		const status = statuses.shift() ?? 204;
		if (status === 0) throw new TypeError("offline");
		return new Response(null, { status });
	});
	const create = () =>
		recents({
			baseUrl: "http://site.test",
			fetch,
			storage,
			keepVisitorList,
		});
	const login = (token: string) => storage.items.set(TOKEN_KEY, token);
	const logout = () => storage.items.delete(TOKEN_KEY);
	return { storage, sent, statuses, create, store: create(), login, logout };
}

const visit = (code: string) => ({ code, name: `Ad ${code}` });
const codes = (visits: { code: string }[]) => visits.map((v) => v.code);

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

describe("a Ziyaretçi's Son Ziyaretler", () => {
	it("stay in the browser, newest first, each Kod once", async () => {
		const { store, sent } = setup();

		for (const code of ["01", "0101", "01"]) {
			store.visit("visitor", visit(code));
		}
		await store.session("visitor");
		await vi.runAllTimersAsync();

		expect(store.visitorVisits()).toEqual([visit("01"), visit("0101")]);
		expect(sent).toEqual([]);
	});

	it("are at most 50", () => {
		const { store } = setup();

		for (let i = 0; i < 55; i++)
			store.visit("visitor", visit(String(1000 + i)));

		expect(store.visitorVisits()).toHaveLength(50);
		expect(store.visitorVisits()[0].code).toBe("1054");
	});

	it("are empty when what is stored is not ours", () => {
		const { store, storage } = setup();

		for (const junk of ["{", "null", "[1]", '{"visits":[{"code":"x"}]}']) {
			storage.items.set(VISITOR_KEY, junk);
			expect(store.visitorVisits(), junk).toEqual([]);
		}
	});

	it("are removed and not kept while switched off", async () => {
		const { store, storage, sent, login } = setup({ keepVisitorList: false });
		storage.items.set(VISITOR_KEY, JSON.stringify({ visits: [visit("01")] }));

		expect(store.visitorVisits()).toEqual([]);
		store.visit("visitor", visit("0101"));
		login("uye");
		await store.session("member");

		expect(storage.items.has(VISITOR_KEY)).toBe(false);
		expect(storage.setItem).not.toHaveBeenCalled();
		expect(sent).toEqual([]);
	});
});

describe("a Üye's visits", () => {
	it("are sent together once the browsing pauses", async () => {
		const { store, sent, storage, login } = setup();
		login("a");

		store.visit("member", visit("01"));
		await vi.advanceTimersByTimeAsync(4_000);
		store.visit("member", visit("0101"));
		await vi.advanceTimersByTimeAsync(4_000);
		expect(sent).toEqual([]);
		await vi.advanceTimersByTimeAsync(1_000);

		expect(sent).toEqual([
			{ method: "POST", token: "a", codes: ["0101", "01"], keepalive: true },
		]);
		expect(storage.setItem).not.toHaveBeenCalled();
	});

	it("are sent at once when the page is left", async () => {
		const { store, sent, login } = setup();
		login("a");
		store.visit("member", visit("01"));

		await store.flush();
		await vi.runAllTimersAsync();

		expect(sent).toHaveLength(1);
	});

	it("are tried again after a failure, behind nothing newer", async () => {
		const { store, sent, statuses, login } = setup();
		login("a");
		statuses.push(0);
		store.visit("member", visit("01"));
		await store.flush();

		store.visit("member", visit("0101"));
		await store.flush();

		expect(sent[1].codes).toEqual(["0101", "01"]);
	});

	it("never go out under another Hesap's token", async () => {
		const { store, sent, statuses, login, logout } = setup();
		login("a");
		store.visit("member", visit("01"));
		// A logs out before the debounce ran out; B logs in.
		logout();
		statuses.push(401);
		login("b");
		store.visit("member", visit("0101"));
		await store.flush();
		await store.flush();

		expect(sent.map((s) => [s.token, s.codes])).toEqual([
			["a", ["01"]],
			["b", ["0101"]],
		]);
	});

	it("do not come back after clearing, however the sending went", async () => {
		const { store, sent, statuses, login } = setup();
		store.visit("visitor", visit("01"));
		login("a");
		// The merge and a visit both fail.
		statuses.push(0, 0);
		await store.session("member");
		store.visit("member", visit("0101"));
		store.flush();

		await store.clear();
		await store.session("member");
		await store.flush();

		expect(sent.map((s) => s.method)).toEqual(["POST", "POST", "DELETE"]);
	});

	it("are dropped from the queue when the list is cleared", async () => {
		const { store, sent, login } = setup();
		login("a");
		store.visit("member", visit("01"));

		expect((await store.clear()).status).toBe("ok");
		await vi.runAllTimersAsync();

		expect(sent.map((s) => s.method)).toEqual(["DELETE"]);
	});
});

describe("logging in", () => {
	it("merges the browser's list into the Hesap, once", async () => {
		const { store, storage, sent, login } = setup();
		store.visit("visitor", visit("01"));
		store.visit("visitor", visit("0101"));
		login("a");

		await Promise.all([store.session("member"), store.session("member")]);
		await store.session("member");

		expect(sent.map((s) => [s.token, s.codes])).toEqual([
			["a", ["0101", "01"]],
		]);
		expect(storage.items.has(VISITOR_KEY)).toBe(false);
	});

	it("leaves nothing for the next Hesap", async () => {
		const { store, sent, login, logout } = setup();
		store.visit("visitor", visit("01"));
		login("a");
		await store.session("member");
		store.visit("member", visit("0101"));
		await store.flush();

		logout();
		await store.session("visitor");
		expect(store.visitorVisits()).toEqual([]);
		login("b");
		await store.session("member");

		expect(sent.filter((s) => s.token === "b")).toEqual([]);
	});

	it("retries a failed merge while the Oturum lasts", async () => {
		const { store, create, sent, statuses, login } = setup();
		store.visit("visitor", visit("01"));
		login("a");
		statuses.push(500);
		await store.session("member");

		// The next page load.
		await create().session("member");

		expect(sent.map((s) => s.token)).toEqual(["a", "a"]);
		expect(store.visitorVisits()).toEqual([]);
	});

	it("drops a failed merge when the Oturum ends first", async () => {
		const { store, sent, statuses, login, logout } = setup();
		store.visit("visitor", visit("01"));
		login("a");
		statuses.push(0);
		await store.session("member");

		logout();
		await store.session("visitor");
		login("b");
		await store.session("member");

		expect(sent.map((s) => s.token)).toEqual(["a"]);
	});

	it("does not add to a claimed list", async () => {
		const { store, statuses, login, logout } = setup();
		store.visit("visitor", visit("01"));
		login("a");
		statuses.push(0);
		await store.session("member");
		logout();

		store.visit("visitor", visit("0101"));

		expect(codes(store.visitorVisits())).toEqual(["0101"]);
	});

	it("does not keep asking with Kods the server refuses", async () => {
		const { store, statuses, login } = setup();
		store.visit("visitor", visit("01"));
		login("a");
		statuses.push(404);

		await store.session("member");

		expect(store.visitorVisits()).toEqual([]);
	});
});
