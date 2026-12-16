import { describe, expect, it } from "vitest";
import { messages } from "./messages";

function leaves(node: object, path: string[] = []): [string, unknown][] {
	return Object.entries(node).flatMap(([key, value]) =>
		typeof value === "object" && value !== null
			? leaves(value, [...path, key])
			: [[[...path, key].join("."), value]],
	);
}

describe("messages", () => {
	it.each(leaves(messages))("%s is a non-empty string", (_path, value) => {
		expect(value).toEqual(expect.stringMatching(/\S/));
	});
});
