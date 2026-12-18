import { createFileRoute, notFound } from "@tanstack/react-router";
import { AccountPage } from "#/components/account-page";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/hesap")({
	loader: async ({ context }) => {
		if (!(await context.queryClient.ensureQueryData(membershipQuery()))) {
			throw notFound();
		}
	},
	head: () =>
		pageHead({
			title: `${messages.account.heading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: AccountPage,
});
