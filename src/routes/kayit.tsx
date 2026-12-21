import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AuthForm } from "#/components/auth-form";
import { messages } from "#/lib/messages";
import { actions } from "#/lib/mock/store";
import { pageHead } from "#/lib/seo";

export const Route = createFileRoute("/kayit")({
	head: () =>
		pageHead({
			title: `${messages.auth.registerHeading} | ${messages.app.title}`,
			noindex: true,
		}),
	component: Register,
});

function Register() {
	const navigate = useNavigate();
	return (
		<AuthForm
			mode="register"
			onSubmit={({ email, name }) => {
				actions.login(email, name);
				navigate({ to: "/profil" });
			}}
		/>
	);
}
