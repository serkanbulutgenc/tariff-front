import { Link, useNavigate } from "@tanstack/react-router";
import { buttonVariants } from "#/components/ui/button";
import { useIsAdmin } from "#/lib/api/admin-queries";
import { logOut } from "#/lib/auth/api";
import { useAuth, useHydrated } from "#/lib/auth/store";
import { messages } from "#/lib/messages";
import { cn } from "#/lib/utils";

/** Login and register, or the account's links; all of it client-side. */
export function AccountMenu() {
	const { token, pending } = useAuth();
	const hydrated = useHydrated();
	const admin = useIsAdmin();
	const navigate = useNavigate();
	const small = cn(buttonVariants({ variant: "ghost", size: "sm" }));

	// Before hydration nobody is known, so show the signed-out links.
	if (!hydrated || !token || pending) {
		return (
			<div className="flex items-center gap-2">
				<Link to="/giris" className={small}>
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
			{admin && (
				<Link to="/yonetim" className={small}>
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
				className={small}
				onClick={async () => {
					await logOut();
					navigate({ to: "/" });
				}}
			>
				{messages.nav.logout}
			</button>
		</div>
	);
}
