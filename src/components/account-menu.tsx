import { Link, useNavigate } from "@tanstack/react-router";
import { buttonVariants } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { actions, useMock } from "#/lib/mock/store";
import { cn } from "#/lib/utils";

/** Login and register, or the account's links; all of it client-side. */
export function AccountMenu() {
	const { session } = useMock();
	const navigate = useNavigate();

	if (!session) {
		return (
			<div className="flex items-center gap-2">
				<Link
					to="/giris"
					className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
				>
					{messages.nav.login}
				</Link>
				<Link
					to="/kayit"
					className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
				>
					{messages.nav.register}
				</Link>
			</div>
		);
	}

	return (
		<div className="flex flex-wrap items-center gap-2">
			{session.role === "admin" && (
				<Link
					to="/yonetim"
					className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
				>
					{messages.nav.admin}
				</Link>
			)}
			<Link
				to="/profil"
				className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
			>
				{messages.nav.profile}
			</Link>
			<button
				type="button"
				className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
				onClick={() => {
					actions.logout();
					navigate({ to: "/" });
				}}
			>
				{messages.nav.logout}
			</button>
		</div>
	);
}
