import { getAuth, setAuth } from "./store";

const AUTH = "/api/auth/app/v1";

type Outcome = "ok" | "verify" | "invalid" | "limited" | "failed";

async function send(
	path: string,
	method: "GET" | "POST" | "DELETE",
	body?: unknown,
	token?: string | null,
) {
	const headers: Record<string, string> = {};
	if (body !== undefined) headers["Content-Type"] = "application/json";
	if (token) headers["X-Session-Token"] = token;
	const response = await fetch(`${AUTH}${path}`, {
		method,
		headers,
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	let json: {
		data?: { user?: { email?: string } };
		meta?: { session_token?: string };
	} = {};
	try {
		json = await response.json();
	} catch {
		// An empty or non-JSON body: the status says enough.
	}
	return { status: response.status, json };
}

/** The outcome of an attempt, and the token it carried, if any. */
function outcome(
	result: Awaited<ReturnType<typeof send>>,
	previous: string | null,
): { result: Outcome; token: string | null } {
	const token = result.json.meta?.session_token ?? previous;
	if (result.status === 200) return { result: "ok", token };
	if (result.status === 401) return { result: "verify", token };
	if (result.status === 429) return { result: "limited", token: previous };
	if (result.status === 400) return { result: "invalid", token: previous };
	return { result: "failed", token: previous };
}

/** The e-mail of the signed-in Üye, or null if the token is not (or no longer) good. */
async function readEmail(token: string): Promise<string | null> {
	const { status, json } = await send("/auth/session", "GET", undefined, token);
	return status === 200 ? (json.data?.user?.email ?? null) : null;
}

async function finish(token: string | null, fallbackEmail: string) {
	if (!token) return;
	const email = (await readEmail(token)) ?? fallbackEmail;
	setAuth({ token, pending: false, email, admin: null });
}

export async function signUp(email: string, password: string) {
	const { result, token } = outcome(
		await send("/auth/signup", "POST", { email, password }),
		null,
	);
	if (result === "verify" && token) {
		setAuth({ token, pending: true, email, admin: null });
	}
	return result;
}

export async function verifyEmail(code: string) {
	const current = getAuth();
	const { result, token } = outcome(
		await send("/auth/email/verify", "POST", { key: code }, current.token),
		current.token,
	);
	if (result === "ok") await finish(token, current.email ?? "");
	return result;
}

export async function resendCode() {
	const { token } = getAuth();
	const { status } = await send(
		"/auth/email/verify/resend",
		"POST",
		undefined,
		token,
	);
	return status === 200 || status === 401 ? "ok" : "failed";
}

export async function logIn(email: string, password: string) {
	const { result, token } = outcome(
		await send("/auth/login", "POST", { email, password }),
		null,
	);
	if (result === "ok") await finish(token, email);
	if (result === "verify" && token) {
		setAuth({ token, pending: true, email, admin: null });
	}
	return result;
}

export async function logOut() {
	const { token } = getAuth();
	setAuth({ token: null, pending: false, email: null, admin: null });
	if (token) {
		try {
			await send("/auth/session", "DELETE", undefined, token);
		} catch {
			// Signed out here either way.
		}
	}
}
