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
export function unwrapPublished<T>(request: ApiRequest<T>): Promise<T | null> {
	return unwrapUnless(request, "data_unavailable");
}

/** Like `unwrap`, but null while search is down. */
export function unwrapSearch<T>(request: ApiRequest<T>): Promise<T | null> {
	return unwrapUnless(request, "search_unavailable");
}

type ApiRequest<T> = Promise<{
	data?: T;
	error?: { code?: string };
	response: Response;
}>;

/** Null for a 503 with this error code. */
async function unwrapUnless<T>(
	request: ApiRequest<T>,
	code: string,
): Promise<T | null> {
	// A network failure is left for `unwrap` to report.
	const result = await request.catch(() => undefined);
	if (result?.response.status === 503 && result.error?.code === code) {
		return null;
	}
	return unwrap(request);
}
