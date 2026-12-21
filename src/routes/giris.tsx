import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "#/components/auth-form";
import { messages } from "#/lib/messages";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/giris")({
	head: () =>
		pageHead({
			title: `${messages.auth.loginHeading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: () => <AuthForm mode="login" />,
});
