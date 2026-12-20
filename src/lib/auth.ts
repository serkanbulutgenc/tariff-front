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
	/** The password was right; the authenticator app's code is next. */
	| { status: "totp" }
	/** A password reset code is on its way; entered with the new password. */
	| { status: "resetCode" }
	| { status: "anonymous" }
	| { status: "invalid"; errors: AuthError[] }
	| { status: "rateLimited" }
	/** There is no code to check or resend any more. */
	| { status: "gone" }
	| { status: "error" };

export type Credentials = { email: string; password: string };

type Address = { email: string; verified: boolean };

type Body = {
	/** For `account/email`, a list of addresses instead. */
	data?: {
		user?: { email?: string };
		flows?: { id: string; is_pending?: boolean }[];
	};
	meta?: {
		session_token?: string;
		is_authenticated?: boolean;
		/** For setting up an authenticator app. */
		secret?: string;
		totp_url?: string;
	};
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
	): Promise<{ status: number; result: AuthResult; json: Body }> {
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
			return { status: 0, result: { status: "error" }, json: {} };
		}
		if (json.meta?.session_token) {
			storage.setItem(TOKEN_KEY, json.meta.session_token);
		}
		const result = read(response.status, json);
		return { status: response.status, result, json };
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
			case 401: {
				// Logged in, but asked for the password again: not a logout.
				if (body.meta?.is_authenticated) return { status: "error" };
				const pending = (id: string) =>
					body.data?.flows?.some((flow) => flow.id === id && flow.is_pending);
				if (pending("verify_email")) return { status: "verify" };
				if (pending("mfa_authenticate")) return { status: "totp" };
				if (pending("password_reset_by_code")) return { status: "resetCode" };
				return { status: "anonymous" };
			}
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

	/**
	 * Sign-up, login and reset requests: not tied to whatever Oturum was stored
	 * before.
	 */
	async function anew(path: string, body: object): Promise<AuthResult> {
		let reply = await send("POST", path, body);
		// The stored token was stale: it is gone now, so once more without it.
		if (reply.status === 410) reply = await send("POST", path, body);
		// Already logged in, for example in another tab.
		return reply.status === 409 ? session() : reply.result;
	}

	return {
		session,
		/** The authenticator app's code, after the password. */
		totp: async (code: string) =>
			(await send("POST", "auth/2fa/authenticate", { code })).result,
		/**
		 * A new key to set up an authenticator app with. Null for anyone who may
		 * not: not staff, or already set up.
		 */
		async newAuthenticator(): Promise<{ secret: string; url: string } | null> {
			const { json } = await send("GET", "account/authenticators/totp");
			const { secret, totp_url: url } = json.meta ?? {};
			return secret && url ? { secret, url } : null;
		},
		/** Asks for the password first: allauth wants it entered just now. */
		async addAuthenticator(
			password: string,
			code: string,
		): Promise<AuthResult | { status: "added" }> {
			const confirmed = await send("POST", "auth/reauthenticate", { password });
			if (confirmed.status !== 200) return confirmed.result;
			const added = await send("POST", "account/authenticators/totp", { code });
			return added.status === 200 ? { status: "added" } : added.result;
		},
		signup: (credentials: Credentials) => anew("auth/signup", credentials),
		async login(credentials: Credentials): Promise<AuthResult> {
			const result = await anew("auth/login", credentials);
			// The password was right, yet nothing follows: the Hesap is disabled.
			return result.status === "anonymous"
				? { status: "invalid", errors: [{ code: "account_inactive" }] }
				: result;
		},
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

		requestReset: (email: string) => anew("auth/password/request", { email }),
		/** "anonymous" is success: it logs nobody in, and every Oturum ends. */
		async resetPassword(code: string, password: string): Promise<AuthResult> {
			const body = { key: code, password };
			const reply = await send("POST", "auth/password/reset", body);
			// The request this code belonged to is gone.
			if (reply.status === 410) return { status: "gone" };
			if (reply.result.status === "anonymous") forget();
			return reply.result;
		},
		/** The other Oturumlar end; this one goes on under a new token. */
		changePassword: async (current: string, password: string) =>
			(
				await send("POST", "account/password/change", {
					current_password: current,
					new_password: password,
				})
			).result,
		/** A code goes to the new address; `verify` takes it. No Oturum ends. */
		async changeEmail(email: string, password: string): Promise<AuthResult> {
			const confirmed = await send("POST", "auth/reauthenticate", { password });
			if (confirmed.status !== 200) return confirmed.result;
			return (await send("POST", "account/email", { email })).result;
		},
		/** The new address still waiting for its code, if any. */
		async pendingEmail(): Promise<string | null> {
			const { status, json } = await send("GET", "account/email");
			const list =
				status === 200 && Array.isArray(json.data)
					? (json.data as Address[])
					: [];
			return list.find((address) => !address.verified)?.email ?? null;
		},
		cancelEmailChange: async (email: string) =>
			(await send("DELETE", "account/email", { email })).result,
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
		rate_limited: rateLimited,
		password_too_short: errors.tooShort,
		password_too_long: errors.tooLong,
		password_too_common: errors.tooCommon,
		password_too_similar: errors.tooSimilar,
		enter_current_password: errors.wrongPassword,
		incorrect_password: errors.wrongPassword,
		duplicate_email: errors.sameEmail,
		email_taken: errors.emailTaken,
		account_inactive: errors.inactive,
		required: errors.required,
	};
	return known[code] ?? errors.other;
}
