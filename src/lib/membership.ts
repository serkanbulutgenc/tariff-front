import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { membershipFlag } from "./membership-flag";

/**
 * Whether this deployment offers Hesap. The server's MEMBERSHIP_ENABLED, the
 * same variable Django reads; while off, nothing about it is shown.
 */
const getMembership = createServerFn().handler(() =>
	membershipFlag(process.env.MEMBERSHIP_ENABLED),
);

export const membershipQuery = () =>
	queryOptions({
		queryKey: ["membership"],
		queryFn: () => getMembership(),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});
