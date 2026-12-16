import { createIsomorphicFn } from "@tanstack/react-start";
import createClient from "openapi-fetch";
import type { paths } from "./schema.gen";

// SSR talks to Django directly; the browser only ever uses relative /api paths.
// The env var is read per request, so the built server honours it at runtime.
const apiBaseUrl = createIsomorphicFn()
	.server(() => process.env.API_INTERNAL_URL || "http://127.0.0.1:8000")
	.client(() => "");

export function apiClient() {
	return createClient<paths>({ baseUrl: apiBaseUrl() });
}
