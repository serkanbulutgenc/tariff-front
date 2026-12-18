import { describe, expect, it } from "vitest";
import { membershipFlag } from "./membership-flag";

describe("membershipFlag", () => {
	it("is off unless switched on", () => {
		for (const value of [undefined, "", "False", "false", "0", "no"]) {
			expect(membershipFlag(value)).toBe(false);
		}
	});

	it("reads what Django reads as true", () => {
		for (const value of ["True", "true", "1", "yes", "on", " true "]) {
			expect(membershipFlag(value)).toBe(true);
		}
	});
});
