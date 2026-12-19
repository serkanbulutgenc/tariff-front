/**
 * The Üye's data as a whole: downloading it, and deleting the Hesap. Both send
 * the password again. Call in the browser only.
 */
import type { components } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";
import { type Dependencies, meRequests } from "./me";

export type AccountExport = components["schemas"]["AccountExport"];

export function accountClient(
	dependencies: Dependencies & { storage: Pick<Storage, "removeItem"> },
) {
	const { api, send } = meRequests(dependencies);

	return {
		download: (password: string) =>
			send<AccountExport>((options) =>
				api.POST("/api/v1/me/export/", { body: { password }, ...options }),
			),
		/** The server ends every Oturum; this browser forgets its token. */
		async remove(password: string) {
			const result = await send<undefined>((options) =>
				api.POST("/api/v1/me/delete/", { body: { password }, ...options }),
			);
			if (result.status === "ok") dependencies.storage.removeItem(TOKEN_KEY);
			return result;
		},
	};
}
