import { createServerOnlyFn } from "@tanstack/react-start";
import { membershipFlag } from "./membership-flag";

/** YAZI_ENABLED for server routes (the sitemap), which have no loader. */
export const yaziEnabled = createServerOnlyFn(() =>
	membershipFlag(process.env.YAZI_ENABLED),
);
