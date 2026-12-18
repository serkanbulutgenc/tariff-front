/** Reads MEMBERSHIP_ENABLED as Django does; off unless switched on. */
export function membershipFlag(value: string | undefined): boolean {
	return ["true", "1", "yes", "y", "on", "ok"].includes(
		value?.trim().toLowerCase() ?? "",
	);
}
