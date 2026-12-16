import { isNotFound } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { unwrap } from "./unwrap";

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
