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

/** Like `unwrap`, but null while no edition has been published yet. */
export async function unwrapPublished<T>(
	request: Promise<{
		data?: T;
		error?: { code?: string };
		response: Response;
	}>,
): Promise<T | null> {
	// A network failure is left for `unwrap` to report.
	const result = await request.catch(() => undefined);
	if (
		result?.response.status === 503 &&
		result.error?.code === "data_unavailable"
	) {
		return null;
	}
	return unwrap(request);
}
