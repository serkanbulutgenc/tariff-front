import { describe, expect, it, vi } from "vitest";
import { authClient, authErrorMessage, TOKEN_KEY } from "./auth";
import { messages } from "./messages";

function memoryStorage(initial: Record<string, string> = {}) {
	const values = new Map(Object.entries(initial));
	return {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => {
			values.set(key, value);
		},
		removeItem: (key: string) => {
			values.delete(key);
		},
	};
}

type Reply = { status: number; body?: unknown };

function setup(replies: Reply[], token?: string) {
	const storage = memoryStorage(token ? { [TOKEN_KEY]: token } : {});
	const fetch = vi.fn(async (_url: string, _init?: RequestInit) => {
		const reply = replies.shift();
		if (!reply) throw new Error("no more replies");
		return new Response(JSON.stringify(reply.body ?? {}), {
			status: reply.status,
		});
	});
	const client = authClient({ fetch, storage });
	const sent = (call: number) => {
		const [url, init] = fetch.mock.calls[call];
		return {
			url,
			method: init?.method,
			token: new Headers(init?.headers).get("x-session-token"),
			body: init?.body ? JSON.parse(String(init.body)) : undefined,
		};
	};
	return { client, storage, fetch, sent };
}

const pending = (token: string) => ({
	status: 401,
	body: {
		data: { flows: [{ id: "verify_email", is_pending: true }] },
		meta: { session_token: token, is_authenticated: false },
	},
});
const loggedIn = (token?: string) => ({
	status: 200,
	body: {
		data: { user: { email: "uye@example.com" } },
		meta: { session_token: token, is_authenticated: true },
	},
});
const credentials = { email: "uye@example.com", password: "p" };

const codeNeeded = (token: string) => ({
	status: 401,
	body: {
		data: { flows: [{ id: "mfa_authenticate", is_pending: true }] },
		meta: { session_token: token, is_authenticated: false },
	},
});

describe("authClient", () => {
	it("asks for the authenticator code after the password", async () => {
		const { client, sent } = setup([codeNeeded("t1"), loggedIn("t2")]);

		expect(await client.login(credentials)).toEqual({ status: "totp" });
		expect(await client.totp("123456")).toEqual({
			status: "authenticated",
			email: "uye@example.com",
		});
		expect(sent(1)).toEqual({
			url: "/api/auth/app/v1/auth/2fa/authenticate",
			method: "POST",
			token: "t1",
			body: { code: "123456" },
		});
	});

	it("offers a key only where the server does", async () => {
		const offer = { secret: "KEY", totp_url: "otpauth://totp/a" };
		const { client } = setup(
			[{ status: 404, body: { meta: offer } }, { status: 404 }],
			"t1",
		);

		expect(await client.newAuthenticator()).toEqual({
			secret: "KEY",
			url: "otpauth://totp/a",
		});
		expect(await client.newAuthenticator()).toBeNull();
	});

	it("does not add an authenticator on a wrong password", async () => {
		const errors = [{ code: "incorrect_password", param: "password" }];
		const { client, fetch } = setup([{ status: 400, body: { errors } }], "t1");

		expect(await client.addAuthenticator("p", "123456")).toEqual({
			status: "invalid",
			errors,
		});
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it("asks for the code after sign-up and keeps the token", async () => {
		const { client, storage, sent } = setup([pending("t1")]);

		expect(await client.signup(credentials)).toEqual({ status: "verify" });
		expect(storage.getItem(TOKEN_KEY)).toBe("t1");
		expect(sent(0)).toEqual({
			url: "/api/auth/app/v1/auth/signup",
			method: "POST",
			token: null,
			body: credentials,
		});
	});

	it("sends the token with the code and replaces a rotated one", async () => {
		const { client, storage, sent } = setup([loggedIn("t2")], "t1");

		expect(await client.verify("123456")).toEqual({
			status: "authenticated",
			email: "uye@example.com",
		});
		expect(sent(0).token).toBe("t1");
		expect(sent(0).body).toEqual({ key: "123456" });
		expect(storage.getItem(TOKEN_KEY)).toBe("t2");
	});

	it("does not ask the server who a Ziyaretçi is", async () => {
		const { client, fetch } = setup([]);

		expect(await client.session()).toEqual({ status: "anonymous" });
		expect(fetch).not.toHaveBeenCalled();
	});

	it("forgets a token the server no longer knows", async () => {
		const { client, storage } = setup([{ status: 410 }], "old");

		expect(await client.session()).toEqual({ status: "anonymous" });
		expect(storage.getItem(TOKEN_KEY)).toBeNull();
	});

	it("logs in again without a token the server no longer knows", async () => {
		const { client, sent } = setup([{ status: 410 }, loggedIn("t3")], "old");

		expect((await client.login(credentials)).status).toBe("authenticated");
		expect(sent(1).token).toBeNull();
	});

	it("removes the token on logout", async () => {
		const { client, storage, sent } = setup([{ status: 401 }], "t1");

		expect(await client.logout()).toEqual({ status: "anonymous" });
		expect(sent(0).method).toBe("DELETE");
		expect(storage.getItem(TOKEN_KEY)).toBeNull();
	});

	it("keeps the token when logout did not reach the server", async () => {
		const { client, storage } = setup([], "t1");

		expect(await client.logout()).toEqual({ status: "error" });
		expect(storage.getItem(TOKEN_KEY)).toBe("t1");
	});

	it("reports the error codes of refused input", async () => {
		const { client } = setup([
			{
				status: 400,
				body: {
					errors: [{ code: "password_too_common", param: "password" }],
				},
			},
		]);

		expect(await client.signup(credentials)).toEqual({
			status: "invalid",
			errors: [{ code: "password_too_common", param: "password" }],
		});
	});

	it.each([
		[429, "rateLimited"],
		[409, "gone"],
		[500, "error"],
	])("answers %i to a code as %s", async (status, expected) => {
		const { client } = setup([{ status }], "t1");

		expect((await client.verify("123456")).status).toBe(expected);
	});

	it("waits for the new code after a resend", async () => {
		const { client } = setup([{ status: 200 }], "t1");

		expect(await client.resend()).toEqual({ status: "verify" });
	});
});

const resetPending = (token?: string) => ({
	status: 401,
	body: {
		data: { flows: [{ id: "password_reset_by_code", is_pending: true }] },
		meta: { session_token: token, is_authenticated: false },
	},
});
const anonymous = { status: 401, body: { meta: { is_authenticated: false } } };
describe("a disabled Hesap", () => {
	it("is said so: the password was right and nothing follows", async () => {
		const { client } = setup([anonymous]);

		expect(await client.login(credentials)).toEqual({
			status: "invalid",
			errors: [{ code: "account_inactive" }],
		});
		expect(authErrorMessage({ code: "account_inactive" })).toBe(
			"Bu Hesap devre dışı bırakılmış.",
		);
	});
});

const addresses = (...data: { email: string; verified: boolean }[]) => ({
	status: 200,
	body: { data },
});

describe("password reset", () => {
	it("asks for the code and keeps the token of the request", async () => {
		const { client, storage, sent } = setup([resetPending("r1")]);

		expect(await client.requestReset("uye@example.com")).toEqual({
			status: "resetCode",
		});
		expect(storage.getItem(TOKEN_KEY)).toBe("r1");
		expect(sent(0).url).toBe("/api/auth/app/v1/auth/password/request");
		expect(sent(0).body).toEqual({ email: "uye@example.com" });
	});

	it("asks again without a token the server no longer knows", async () => {
		const { client, sent } = setup(
			[{ status: 410 }, resetPending("r2")],
			"old",
		);

		expect((await client.requestReset("uye@example.com")).status).toBe(
			"resetCode",
		);
		expect(sent(1).token).toBeNull();
	});

	it("logs nobody in and forgets the token: every Oturum has ended", async () => {
		const { client, storage, sent } = setup([anonymous], "r1");

		expect(await client.resetPassword("123456", "p")).toEqual({
			status: "anonymous",
		});
		expect(sent(0).body).toEqual({ key: "123456", password: "p" });
		expect(storage.getItem(TOKEN_KEY)).toBeNull();
	});

	it.each([409, 410])("does not call %i a changed password", async (status) => {
		const { client } = setup([{ status }], "r1");

		expect(await client.resetPassword("123456", "p")).toEqual({
			status: "gone",
		});
	});

	it("keeps the token while the code can still be tried", async () => {
		const { client, storage } = setup(
			[{ status: 400, body: { errors: [{ code: "incorrect_code" }] } }],
			"r1",
		);

		expect((await client.resetPassword("000000", "p")).status).toBe("invalid");
		expect(storage.getItem(TOKEN_KEY)).toBe("r1");
	});
});

describe("password change", () => {
	it("keeps this Oturum under its new token", async () => {
		const { client, storage, sent } = setup([loggedIn("t2")], "t1");

		expect((await client.changePassword("old", "new")).status).toBe(
			"authenticated",
		);
		expect(sent(0).url).toBe("/api/auth/app/v1/account/password/change");
		expect(sent(0).body).toEqual({
			current_password: "old",
			new_password: "new",
		});
		expect(storage.getItem(TOKEN_KEY)).toBe("t2");
	});
});

describe("e-mail change", () => {
	it("confirms the password, then asks for the new address's code", async () => {
		const { client, sent } = setup([loggedIn(), addresses()], "t1");

		expect(await client.changeEmail("yeni@example.com", "p")).toEqual({
			status: "verify",
		});
		expect(sent(0).url).toBe("/api/auth/app/v1/auth/reauthenticate");
		expect(sent(0).body).toEqual({ password: "p" });
		expect(sent(1).url).toBe("/api/auth/app/v1/account/email");
		expect(sent(1).body).toEqual({ email: "yeni@example.com" });
	});

	it("goes no further with a wrong password", async () => {
		const errors = [{ code: "incorrect_password", param: "password" }];
		const { client, fetch } = setup([{ status: 400, body: { errors } }], "t1");

		expect(await client.changeEmail("yeni@example.com", "x")).toEqual({
			status: "invalid",
			errors,
		});
		expect(fetch).toHaveBeenCalledTimes(1);
	});

	it("knows which address still waits for its code", async () => {
		const { client } = setup(
			[
				addresses(
					{ email: "uye@example.com", verified: true },
					{ email: "yeni@example.com", verified: false },
				),
				addresses({ email: "uye@example.com", verified: true }),
			],
			"t1",
		);

		expect(await client.pendingEmail()).toBe("yeni@example.com");
		expect(await client.pendingEmail()).toBeNull();
	});

	it("drops a change that was given up", async () => {
		const { client, sent } = setup([addresses()], "t1");

		await client.cancelEmailChange("yeni@example.com");

		expect(sent(0).method).toBe("DELETE");
		expect(sent(0).body).toEqual({ email: "yeni@example.com" });
	});
});

describe("authErrorMessage", () => {
	it("is Turkish for every known code, whatever the server said", () => {
		expect(authErrorMessage({ code: "email_password_mismatch" })).toBe(
			"E-posta veya parola hatalı.",
		);
		expect(authErrorMessage({ code: "something_new" })).toBe(
			messages.auth.errors.other,
		);
		expect(authErrorMessage({ code: "invalid", param: "email" })).toBe(
			messages.auth.errors.invalidEmail,
		);
	});

	it("has one message for every rate limit", () => {
		expect(authErrorMessage({ code: "too_many_login_attempts" })).toBe(
			messages.auth.rateLimited,
		);
		expect(messages.auth.rateLimited).toBe(
			"Çok fazla deneme, lütfen biraz sonra tekrar deneyin.",
		);
	});
});
