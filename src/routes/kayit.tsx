import { createFileRoute, notFound } from "@tanstack/react-router";
import { AuthPage } from "#/components/auth-page";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/kayit")({
	loader: async ({ context }) => {
		if (!(await context.queryClient.ensureQueryData(membershipQuery()))) {
			throw notFound();
		}
	},
	head: () =>
		pageHead({
			title: `${messages.auth.signup} | ${messages.app.title}`,
			noindex: true,
		}),
	component: () => <AuthPage mode="signup" />,
});
