import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, keepNonceOnScripts } from "./csp";

describe("contentSecurityPolicy", () => {
	const directives = Object.fromEntries(
		contentSecurityPolicy("abc")
			.split("; ")
			.map((directive) => {
				const [name, ...values] = directive.split(" ");
				return [name, values.join(" ")];
			}),
	);

	it("runs only this origin's scripts and the render's inline ones", () => {
		expect(directives["script-src"]).toBe("'self' 'nonce-abc'");
	});

	it("talks to nobody else", () => {
		expect(directives["default-src"]).toBe("'self'");
		expect(directives["connect-src"]).toBe("'self'");
		expect(directives["object-src"]).toBe("'none'");
		expect(directives["frame-ancestors"]).toBe("'none'");
		expect(directives["base-uri"]).toBe("'self'");
		expect(directives["form-action"]).toBe("'self'");
	});
});

describe("keepNonceOnScripts", () => {
	it("leaves the head's links and meta as they were without a nonce", () => {
		const html =
			'<meta charSet="utf-8" nonce="abc"/><link rel="canonical" href="https://x/a" nonce="abc"/><meta property="csp-nonce" nonce="abc" content="abc"/><script nonce="abc">go()</script>';

		expect(keepNonceOnScripts(html, "abc")).toBe(
			'<meta charSet="utf-8"/><link rel="canonical" href="https://x/a"/><meta property="csp-nonce" content="abc"/><script nonce="abc">go()</script>',
		);
	});
});
