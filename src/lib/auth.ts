/**
 * The browser's side of allauth's headless app client. The Oturum token lives in
 * localStorage and travels in X-Session-Token; the SSR server never sees it, so
 * call these in the browser only.
 */
import { messages } from "./messages";

export const TOKEN_KEY = "tariff.session";

const BASE = "/api/auth/app/v1/";

export type AuthError = { code: string; param?: string };

export type AuthResult =
	| { status: "authenticated"; email: string }
	/** A code is on its way; it is entered next. */
	| { status: "verify" }
	| { status: "anonymous" }
	| { status: "invalid"; errors: AuthError[] }
	| { status: "rateLimited" }
	/** There is no code to check or resend any more. */
	| { status: "gone" }
	| { status: "error" };

export type Credentials = { email: string; password: string };

type Body = {
	data?: {
		user?: { email?: string };
		flows?: { id: string; is_pending?: boolean }[];
	};
	meta?: { session_token?: string };
	errors?: AuthError[];
};

type Dependencies = {
	fetch: (url: string, init?: RequestInit) => Promise<Response>;
	storage: Pick<Storage, "getItem" | "setItem" | "removeItem">;
};

export function authClient({ fetch, storage }: Dependencies) {
	const token = () => storage.getItem(TOKEN_KEY);
	const forget = () => storage.removeItem(TOKEN_KEY);

	async function send(
		method: string,
		path: string,
		body?: object,
	): Promise<{ status: number; result: AuthResult }> {
		const headers: Record<string, string> = {};
		const current = token();
		if (current) headers["X-Session-Token"] = current;
		if (body) headers["Content-Type"] = "application/json";
		let response: Response;
		let json: Body;
		try {
			response = await fetch(BASE + path, {
				method,
				headers,
				body: body && JSON.stringify(body),
				signal: AbortSignal.timeout(20_000),
			});
			json = ((await response.json().catch(() => null)) ?? {}) as Body;
		} catch {
			return { status: 0, result: { status: "error" } };
		}
		if (json.meta?.session_token) {
			storage.setItem(TOKEN_KEY, json.meta.session_token);
		}
		return { status: response.status, result: read(response.status, json) };
	}

	function read(status: number, body: Body): AuthResult {
		const email = body.data?.user?.email;
		switch (status) {
			case 200:
				// A resend answers 200 with no user.
				return email
					? { status: "authenticated", email }
					: { status: "verify" };
			case 400:
				return { status: "invalid", errors: body.errors ?? [] };
			case 401:
				return body.data?.flows?.some(
					(flow) => flow.id === "verify_email" && flow.is_pending,
				)
					? { status: "verify" }
					: { status: "anonymous" };
			case 409:
				return { status: "gone" };
			case 410:
				forget();
				return { status: "anonymous" };
			case 429:
				return { status: "rateLimited" };
			default:
				return { status: "error" };
		}
	}

	const session = async (): Promise<AuthResult> =>
		token()
			? (await send("GET", "auth/session")).result
			: { status: "anonymous" };

	/** Sign-up and login: not tied to whatever Oturum was stored before. */
	async function start(path: string, body: Credentials): Promise<AuthResult> {
		let reply = await send("POST", path, body);
		// The stored token was stale: it is gone now, so once more without it.
		if (reply.status === 410) reply = await send("POST", path, body);
		// Already logged in, for example in another tab.
		return reply.status === 409 ? session() : reply.result;
	}

	return {
		session,
		signup: (credentials: Credentials) => start("auth/signup", credentials),
		login: (credentials: Credentials) => start("auth/login", credentials),
		verify: async (code: string) =>
			(await send("POST", "auth/email/verify", { key: code })).result,
		resend: async () => (await send("POST", "auth/email/verify/resend")).result,
		/** Ends the Oturum on the server; also drops a half-done verification. */
		async logout(): Promise<AuthResult> {
			const { result } = await send("DELETE", "auth/session");
			// Keep the token if the server may still hold the Oturum.
			if (result.status === "anonymous") forget();
			return result;
		},
	};
}

export type AuthClient = ReturnType<typeof authClient>;

/** Our own words for allauth's error codes: the server's are English. */
export function authErrorMessage({ code, param }: AuthError): string {
	const { errors, rateLimited } = messages.auth;
	if (code === "too_many_login_attempts") return rateLimited;
	if (code === "invalid" && param === "email") return errors.invalidEmail;
	const known: Record<string, string> = {
		email_password_mismatch: errors.mismatch,
		incorrect_code: errors.incorrectCode,
		password_too_short: errors.tooShort,
		password_too_long: errors.tooLong,
		password_too_common: errors.tooCommon,
		password_too_similar: errors.tooSimilar,
		required: errors.required,
	};
	return known[code] ?? errors.other;
}
