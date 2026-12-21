import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthForm } from "#/components/auth-form";
import { messages } from "#/lib/messages";
import { actions } from "#/lib/mock/store";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/giris")({
	head: () =>
		pageHead({
			title: `${messages.auth.loginHeading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: Login,
});

function Login() {
	const navigate = useNavigate();
	return (
		<AuthForm
			mode="login"
			onSubmit={({ email }) => {
				actions.login(email);
				navigate({
					to:
						email.toLowerCase() === "admin@example.com"
							? "/yonetim"
							: "/profil",
				});
			}}
		/>
	);
}
