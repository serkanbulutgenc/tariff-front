import createClient from "openapi-fetch";
import { logOut } from "#/lib/auth/api";
import { getAuth } from "#/lib/auth/store";
import type { paths } from "./schema.gen";

/**
 * The API as the signed-in Üye (or Yönetici): browser-only, relative paths,
 * the session token in a header. A 401 means the session is gone.
 */
export function memberClient() {
	return createClient<paths>({
		baseUrl: "",
		headers: { "X-Session-Token": getAuth().token ?? "" },
		fetch: async (request) => {
			const response = await fetch(request);
			if (response.status === 401 && getAuth().token) void logOut();
			return response;
		},
	});
}

/** The body of a successful member call; any other status throws. */
export async function member<T>(
	request: Promise<{ data?: T; response: Response }>,
): Promise<T> {
	const { data, response } = await request;
	if (data === undefined) throw new Error(`api_${response.status}`);
	return data;
}

/** Whether a call succeeded, for the ones that answer 204. */
export async function memberOk(
	request: Promise<{ response: Response }>,
): Promise<void> {
	const { response } = await request;
	if (!response.ok) throw new Error(`api_${response.status}`);
}
