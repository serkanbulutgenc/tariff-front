import * as Sentry from "@sentry/node";
import { scrubEvent, sentryConfig } from "./sentry";

let started = false;

/** Starts Sentry once from the server's runtime env; a no-op without a DSN. */
export function initSentry(): void {
	if (started) return;
	started = true;
	const config = sentryConfig(process.env);
	if (!config) return;
	Sentry.init({ ...config, beforeSend: scrubEvent });
}

export function captureServerError(error: unknown): void {
	initSentry();
	if (Sentry.isInitialized()) Sentry.captureException(error);
}
