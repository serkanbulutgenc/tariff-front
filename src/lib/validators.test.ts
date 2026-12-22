import { describe, expect, it } from "vitest";
import { messages } from "./messages";
import { code, email, newPassword, required } from "./validators";

const { errors } = messages.auth;

describe("validators", () => {
	it("required rejects blanks", () => {
		expect(required("")).toBe(errors.required);
		expect(required("  ")).toBe(errors.required);
		expect(required("a")).toBeUndefined();
	});

	it("email wants an address", () => {
		expect(email("")).toBe(errors.required);
		expect(email("ali")).toBe(errors.invalidEmail);
		expect(email("ali@x")).toBe(errors.invalidEmail);
		expect(email(" ali@x.com ")).toBeUndefined();
	});

	it("newPassword keeps to 10..128 characters", () => {
		expect(newPassword("")).toBe(errors.required);
		expect(newPassword("short")).toBe(errors.tooShort);
		expect(newPassword("x".repeat(129))).toBe(errors.tooLong);
		expect(newPassword("x".repeat(10))).toBeUndefined();
		expect(newPassword("x".repeat(128))).toBeUndefined();
	});

	it("code is six digits, spaces around allowed", () => {
		expect(code("")).toBe(errors.required);
		expect(code("12345")).toBe(errors.invalidCode);
		expect(code("12345a")).toBe(errors.invalidCode);
		expect(code(" 123456 ")).toBeUndefined();
	});
});
