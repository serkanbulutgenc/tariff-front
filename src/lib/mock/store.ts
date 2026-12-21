import { useSyncExternalStore } from "react";
import { seedPosts, seedUsers } from "./seed";
import type { CodeList, HistoryEntry, MockUser, Post, Session } from "./types";

/**
 * The browser-side stand-in for the accounts, posts and admin API that
 * tariff-back does not have yet. State lives in localStorage; the server render
 * and the first client render both see `initial`, so hydration agrees.
 */
export interface MockState {
	session: Session | null;
	saved: string[];
	lists: CodeList[];
	history: HistoryEntry[];
	bookmarks: string[];
	posts: Post[];
	users: MockUser[];
}

const KEY = "tariff-mock-v1";

const initial: MockState = {
	session: null,
	saved: [],
	lists: [],
	history: [],
	bookmarks: [],
	posts: seedPosts,
	users: seedUsers,
};

let state: MockState = initial;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
	if (loaded || typeof window === "undefined") return;
	loaded = true;
	try {
		const raw = window.localStorage.getItem(KEY);
		if (raw) state = { ...initial, ...JSON.parse(raw) };
	} catch {
		state = initial;
	}
}

function emit() {
	for (const listener of listeners) listener();
}

export function update(change: (current: MockState) => MockState) {
	load();
	state = change(state);
	try {
		window.localStorage.setItem(KEY, JSON.stringify(state));
	} catch {
		// Private mode: the change lasts until the page closes.
	}
	emit();
}

function subscribe(listener: () => void) {
	load();
	listeners.add(listener);
	// Loading changes what the first client render saw, so tell it.
	queueMicrotask(emit);
	return () => listeners.delete(listener);
}

const getSnapshot = () => {
	load();
	return state;
};

export function useMock(): MockState {
	return useSyncExternalStore(subscribe, getSnapshot, () => initial);
}

/** Whether the client has read its stored state yet; false on the server. */
export function useHydrated(): boolean {
	return useSyncExternalStore(
		() => () => {},
		() => true,
		() => false,
	);
}

const id = () => Math.random().toString(36).slice(2, 10);

export const actions = {
	login(email: string, name?: string) {
		const admin = email.trim().toLowerCase() === "admin@example.com";
		update((s) => ({
			...s,
			session: {
				id: admin ? "u1" : id(),
				email: email.trim(),
				name: name?.trim() || (admin ? "Yönetici" : email.split("@")[0]),
				role: admin ? "admin" : "user",
			},
		}));
	},
	logout() {
		update((s) => ({ ...s, session: null }));
	},
	updateProfile(name: string, email: string) {
		update((s) =>
			s.session ? { ...s, session: { ...s.session, name, email } } : s,
		);
	},
	toggleSaved(code: string) {
		update((s) => ({
			...s,
			saved: s.saved.includes(code)
				? s.saved.filter((c) => c !== code)
				: [code, ...s.saved],
		}));
	},
	createList(name: string) {
		update((s) => ({
			...s,
			lists: [...s.lists, { id: id(), name: name.trim(), codes: [] }],
		}));
	},
	deleteList(listId: string) {
		update((s) => ({ ...s, lists: s.lists.filter((l) => l.id !== listId) }));
	},
	toggleInList(listId: string, code: string) {
		update((s) => ({
			...s,
			lists: s.lists.map((l) =>
				l.id !== listId
					? l
					: {
							...l,
							codes: l.codes.includes(code)
								? l.codes.filter((c) => c !== code)
								: [...l.codes, code],
						},
			),
		}));
	},
	addHistory(entry: Omit<HistoryEntry, "id" | "at">) {
		update((s) => {
			const last = s.history[0];
			if (
				last &&
				last.code === entry.code &&
				last.group === entry.group &&
				last.cif === entry.cif &&
				last.kdv === entry.kdv &&
				last.igv === entry.igv
			) {
				return s;
			}
			return {
				...s,
				history: [
					{ ...entry, id: id(), at: new Date().toISOString() },
					...s.history,
				].slice(0, 50),
			};
		});
	},
	deleteHistory(entryId: string) {
		update((s) => ({
			...s,
			history: s.history.filter((h) => h.id !== entryId),
		}));
	},
	clearHistory() {
		update((s) => ({ ...s, history: [] }));
	},
	toggleBookmark(slug: string) {
		update((s) => ({
			...s,
			bookmarks: s.bookmarks.includes(slug)
				? s.bookmarks.filter((b) => b !== slug)
				: [slug, ...s.bookmarks],
		}));
	},
	savePost(post: Omit<Post, "id"> & { id?: string }) {
		update((s) => {
			if (post.id) {
				return {
					...s,
					posts: s.posts.map((p) =>
						p.id === post.id ? { ...p, ...post, id: p.id } : p,
					),
				};
			}
			return { ...s, posts: [{ ...post, id: id() }, ...s.posts] };
		});
	},
	setPostStatus(postId: string, status: Post["status"]) {
		update((s) => ({
			...s,
			posts: s.posts.map((p) => (p.id === postId ? { ...p, status } : p)),
		}));
	},
	deletePost(postId: string) {
		update((s) => ({ ...s, posts: s.posts.filter((p) => p.id !== postId) }));
	},
	setUserStatus(userId: string, status: MockUser["status"]) {
		update((s) => ({
			...s,
			users: s.users.map((u) => (u.id === userId ? { ...u, status } : u)),
		}));
	},
};

export function postsForCode(posts: Post[], code: string): Post[] {
	return posts.filter(
		(p) =>
			p.status === "published" &&
			p.codes.some((c) => code.startsWith(c) || c.startsWith(code)),
	);
}
