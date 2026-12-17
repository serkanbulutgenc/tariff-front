import { definePlugin } from "nitro";
import { captureServerError, initSentry } from "../src/lib/sentry.server";

/** Reports errors that reach Nitro (server functions, API-like routes). */
export default definePlugin((nitroApp) => {
	initSentry();
	nitroApp.hooks.hook("error", (error) => captureServerError(error));
});
