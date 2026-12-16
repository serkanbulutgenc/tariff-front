import { isNotFound } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { unwrap, unwrapPublished, unwrapSearch } from "./unwrap";

const reply = (status: number, data?: string) =>
	Promise.resolve({ data, response: new Response(null, { status }) });

describe("unwrap", () => {
	it("returns the data", async () => {
		await expect(unwrap(reply(200, "ok"))).resolves.toBe("ok");
	});

	it("turns a 404 into not-found", async () => {
		await expect(unwrap(reply(404))).rejects.toSatisfy(isNotFound);
	});

	it.each([422, 500, 503])("hides the detail of a %i", async (status) => {
		await expect(unwrap(reply(status))).rejects.toThrow("api_unavailable");
	});

	it("hides the detail of a network failure", async () => {
		const failure = Promise.reject(new Error("ECONNREFUSED 10.0.0.1:8000"));

		await expect(unwrap(failure)).rejects.toThrow(/^api_unavailable$/);
	});
});

describe("unwrapPublished", () => {
	const unavailable = (code: string) =>
		Promise.resolve({
			error: { code },
			response: new Response(null, { status: 503 }),
		});

	it("is null while nothing is published", async () => {
		await expect(
			unwrapPublished(unavailable("data_unavailable")),
		).resolves.toBeNull();
	});

	it("fails on any other 503", async () => {
		await expect(
			unwrapPublished(unavailable("search_unavailable")),
		).rejects.toThrow("api_unavailable");
	});

	it("returns the data", async () => {
		await expect(unwrapPublished(reply(200, "ok"))).resolves.toBe("ok");
	});
});

describe("unwrapSearch", () => {
	const unavailable = (code: string) =>
		Promise.resolve({
			error: { code },
			response: new Response(null, { status: 503 }),
		});

	it("is null while search is unavailable", async () => {
		await expect(
			unwrapSearch(unavailable("search_unavailable")),
		).resolves.toBeNull();
	});

	it("still fails on any other 503", async () => {
		await expect(unwrapSearch(unavailable("other"))).rejects.toThrow(
			"api_unavailable",
		);
	});
});
