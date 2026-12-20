/**
 * Son Ziyaretler. A Ziyaretçi's list lives in this browser only. A Üye's is on
 * the server: visits are queued, debounced, and sent under the Oturum token they
 * were made with, so one Hesap's visits never reach another on a shared browser.
 * Browser only, and only while membership is on.
 */
import { TOKEN_KEY } from "./auth";
import { type Dependencies, meRequests, type RecordPage } from "./me";

/**
 * The one switch for keeping a Ziyaretçi's Son Ziyaretler (tariff-infra#57).
 * Off: nothing is kept for them, what was kept is removed, and neither the pages
 * nor the Aydınlatma Metni speak of it. A Üye's are not affected.
 */
export const VISITOR_RECENTS_ENABLED: boolean = true;

export const VISITOR_KEY = "tariff.recent";
const LIMIT = 50;
const DELAY = 5_000;

export type Visit = { code: string; name: string };

export type Role = "member" | "visitor";

/** `claimed`: being merged into a Hesap, so no longer a Ziyaretçi's to keep. */
type Stored = { claimed?: boolean; visits: Visit[] };

type Options = Omit<Dependencies, "storage"> & {
	storage: Pick<Storage, "getItem" | "setItem" | "removeItem">;
	keepVisitorList?: boolean;
};

export function recents({
	storage,
	keepVisitorList = VISITOR_RECENTS_ENABLED,
	...transport
}: Options) {
	/** Visits not yet sent, newest first, per Oturum token. */
	let pending = new Map<string, string[]>();
	let timer: ReturnType<typeof setTimeout> | undefined;
	let sending: Promise<unknown> = Promise.resolve();
	let merging: Promise<void> | undefined;

	const token = () => storage.getItem(TOKEN_KEY);

	/** /me/ as the holder of one token, whoever is logged in by now. */
	const as = (held: string | null) =>
		meRequests({ ...transport, storage: { getItem: () => held } });

	function read(): Stored {
		try {
			const stored = JSON.parse(storage.getItem(VISITOR_KEY) ?? "null");
			const visits = (stored.visits as Visit[]).filter(
				({ code, name }) => /^\d{1,12}$/.test(code) && typeof name === "string",
			);
			return { claimed: stored.claimed === true, visits };
		} catch {
			// Nothing there, or not what we wrote.
			return { visits: [] };
		}
	}

	function write(stored: Stored) {
		try {
			storage.setItem(VISITOR_KEY, JSON.stringify(stored));
		} catch {
			// Full or forbidden storage: there is just no list.
		}
	}

	const forgetVisitor = () => storage.removeItem(VISITOR_KEY);

	/** `refused`: the server will not take these Kods, however often asked. */
	async function post(held: string, codes: string[]) {
		const { api, send } = as(held);
		let code = 0;
		const result = await send<undefined>(async (options) => {
			const reply = await api.POST("/api/v1/me/recent/", {
				body: { codes },
				// Still delivered when the page is being left.
				keepalive: true,
				...options,
			});
			code = reply.response.status;
			return reply;
		});
		return code === 404 || code === 422 ? "refused" : result.status;
	}

	/** `codes` in front of what already waits for this token. */
	function queue(held: string, codes: string[]) {
		const all = new Set([...codes, ...(pending.get(held) ?? [])]);
		pending.set(held, [...all].slice(0, LIMIT));
	}

	function flush(): Promise<unknown> {
		clearTimeout(timer);
		const batches = [...pending];
		pending = new Map();
		// Started at once: a page being left does not wait for an earlier send.
		const sent = batches.map(async ([held, codes]) => {
			if ((await post(held, codes)) !== "error") return;
			// Newer visits may have been queued meanwhile; they stay in front.
			const newer = pending.get(held) ?? [];
			pending.delete(held);
			queue(held, codes);
			queue(held, newer);
		});
		sending = Promise.all([sending, ...sent]);
		return sending;
	}

	async function mergeOnce(held: string) {
		const { visits } = read();
		if (!keepVisitorList || visits.length === 0) return;
		write({ claimed: true, visits });
		const outcome = await post(
			held,
			visits.map((visit) => visit.code),
		);
		// On a failure it stays, for the next page of this Oturum.
		if ((outcome === "ok" || outcome === "refused") && read().claimed) {
			forgetVisitor();
		}
	}

	/** The Ziyaretçi's list goes into the Hesap that has just logged in. */
	function merge(): Promise<void> {
		const held = token();
		if (!held) return Promise.resolve();
		merging ??= mergeOnce(held).finally(() => {
			merging = undefined;
		});
		return merging;
	}

	return {
		/** A Kodlu Düğüm's page was opened. */
		visit(role: Role, { code, name }: Visit) {
			if (role === "visitor") {
				if (!keepVisitorList) return forgetVisitor();
				const stored = read();
				const others = (stored.claimed ? [] : stored.visits).filter(
					(visit) => visit.code !== code,
				);
				write({ visits: [{ code, name }, ...others].slice(0, LIMIT) });
				return;
			}
			const held = token();
			if (!held) return;
			queue(held, [code]);
			clearTimeout(timer);
			timer = setTimeout(flush, DELAY);
		},
		/** Who is using the browser has been learnt, or has changed. */
		async session(role: Role) {
			if (!keepVisitorList) return forgetVisitor();
			if (role === "member") return merge();
			// Its Oturum ended before the merge did: it is nobody's to see.
			if (read().claimed) forgetVisitor();
		},
		flush,
		visitorVisits: () => (keepVisitorList ? read().visits : []),
		/** Also on logout, so that nothing is left for the next Hesap. */
		forgetVisitor,
		/** The Üye's list, with what this browser still holds sent first. */
		async list(page: number) {
			await merge();
			await flush();
			const { api, send } = as(token());
			return send<RecordPage>((options) =>
				api.GET("/api/v1/me/recent/", {
					params: { query: { page } },
					...options,
				}),
			);
		},
		/** The Üye empties their list. */
		async clear() {
			const held = token();
			// What is on its way must not arrive after the list was emptied, and
			// nothing that failed to be sent may come back later.
			await merging;
			await sending;
			if (held) pending.delete(held);
			forgetVisitor();
			const { api, send } = as(held);
			return send<undefined>((options) =>
				api.DELETE("/api/v1/me/recent/", options),
			);
		},
	};
}

/** Who a session makes of this browser; nothing while that is unknown. */
export function roleOf(status: string | undefined): Role | undefined {
	if (status === "authenticated") return "member";
	if (status === "anonymous" || status === "verify" || status === "totp") {
		return "visitor";
	}
	return undefined;
}
