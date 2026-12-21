import { useSyncExternalStore } from "react";

/**
 * The member's session token (allauth headless, "app" client) lives in
 * localStorage and travels as `X-Session-Token`. Only the browser holds it, so
 * every page that needs it renders after hydration.
 */
export interface AuthState {
	token: string | null;
	/** Signed up but not yet verified by the e-mailed code. */
	pending: boolean;
	email: string | null;
	/** Null until the Yönetici check has answered. */
	admin: boolean | null;
}

const KEY = "tariff-session-v1";
const anonymous: AuthState = {
	token: null,
	pending: false,
	email: null,
	admin: null,
};

let state: AuthState = anonymous;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
	if (loaded || typeof window === "undefined") return;
	loaded = true;
	try {
		const raw = window.localStorage.getItem(KEY);
		if (raw) state = { ...anonymous, ...JSON.parse(raw), admin: null };
	} catch {
		state = anonymous;
	}
}

export function setAuth(next: AuthState) {
	load();
	state = next;
	try {
		if (next.token) {
			window.localStorage.setItem(KEY, JSON.stringify(next));
		} else {
			window.localStorage.removeItem(KEY);
		}
	} catch {
		// Private mode: the session lasts until the page closes.
	}
	for (const listener of listeners) listener();
}

export function getAuth(): AuthState {
	load();
	return state;
}

function subscribe(listener: () => void) {
	load();
	listeners.add(listener);
	// Loading changes what the first client render saw, so tell it.
	queueMicrotask(listener);
	return () => listeners.delete(listener);
}

export function useAuth(): AuthState {
	return useSyncExternalStore(subscribe, getAuth, () => anonymous);
}

/** False on the server and during hydration, so the first paint agrees. */
export function useHydrated(): boolean {
	return useSyncExternalStore(
		() => () => {},
		() => true,
		() => false,
	);
}
