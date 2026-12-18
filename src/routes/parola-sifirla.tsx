import { createFileRoute, notFound } from "@tanstack/react-router";
import { PasswordResetPage } from "#/components/password-reset-page";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/parola-sifirla")({
	loader: async ({ context }) => {
		if (!(await context.queryClient.ensureQueryData(membershipQuery()))) {
			throw notFound();
		}
	},
	head: () =>
		pageHead({
			title: `${messages.account.resetHeading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: PasswordResetPage,
});
