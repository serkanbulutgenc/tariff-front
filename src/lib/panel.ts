import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { membershipFlag } from "./membership-flag";

/**
 * Whether this deployment has the management panel: ADMIN_PANEL_ENABLED, the
 * same variable Django reads. Its login is the site's, so membership too.
 */
const getPanel = createServerFn().handler(
	() =>
		membershipFlag(process.env.ADMIN_PANEL_ENABLED) &&
		membershipFlag(process.env.MEMBERSHIP_ENABLED),
);

export const panelQuery = () =>
	queryOptions({
		queryKey: ["panel"],
		queryFn: () => getPanel(),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});
