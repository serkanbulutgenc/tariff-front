import { notFound } from "@tanstack/react-router";

/**
 * The body of a successful API response. A 404 becomes the router's not-found;
 * every other failure becomes one opaque error, because error messages are
 * serialized into the SSR page and must not carry internal addresses.
 */
export async function unwrap<T>(
	request: Promise<{ data?: T; response: Response }>,
): Promise<T> {
	let result: { data?: T; response: Response };
	try {
		result = await request;
	} catch {
		throw new Error("api_unavailable");
	}
	if (result.response.status === 404) throw notFound();
	if (result.data === undefined) throw new Error("api_unavailable");
	return result.data;
}
