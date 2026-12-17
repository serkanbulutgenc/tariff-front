/**
 * Sentry settings for the server render. Pure: the runtime env goes in, so the
 * image is built once and the DSN is configured on the server.
 */

export type SentryConfig = {
	dsn: string;
	environment: string;
	sendDefaultPii: false;
	skipOpenTelemetrySetup: true;
};

/** `null` (Sentry off) without a DSN, so dev, tests and builds send nothing. */
export function sentryConfig(
	env: Record<string, string | undefined>,
): SentryConfig | null {
	const dsn = env.SENTRY_DSN?.trim();
	if (!dsn) return null;
	return {
		dsn,
		environment: env.NODE_ENV || "production",
		sendDefaultPii: false,
		// Errors only: no tracing, so no OpenTelemetry hooks in the bundle.
		skipOpenTelemetrySetup: true,
	};
}

type EventLike = {
	user?: unknown;
	request?: {
		cookies?: unknown;
		data?: unknown;
		headers?: unknown;
		env?: unknown;
	};
};

/** Drops what could identify a visitor, whatever the SDK attached. */
export function scrubEvent<T extends EventLike>(event: T): T {
	delete event.user;
	if (event.request) {
		delete event.request.cookies;
		delete event.request.data;
		delete event.request.headers;
		delete event.request.env;
	}
	return event;
}
