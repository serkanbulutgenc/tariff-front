import { describe, expect, it } from "vitest";
import { scrubEvent, sentryConfig } from "./sentry";

describe("sentryConfig", () => {
	it("is off without a DSN", () => {
		expect(sentryConfig({})).toBeNull();
		expect(sentryConfig({ SENTRY_DSN: "" })).toBeNull();
		expect(sentryConfig({ SENTRY_DSN: "  " })).toBeNull();
	});

	it("keeps personal data off with a DSN", () => {
		const config = sentryConfig({ SENTRY_DSN: "https://k@o.example/1" });
		expect(config).toMatchObject({
			dsn: "https://k@o.example/1",
			sendDefaultPii: false,
		});
	});
});

describe("scrubEvent", () => {
	it("drops user, cookies, headers and bodies", () => {
		const event = scrubEvent({
			user: { ip_address: "1.2.3.4" },
			request: {
				url: "https://x.example/a",
				cookies: { a: "b" },
				data: "body",
				headers: { cookie: "a=b" },
			},
		});
		expect(event).toEqual({ request: { url: "https://x.example/a" } });
	});
});
