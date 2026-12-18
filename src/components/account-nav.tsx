import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { browserAuth, useSession } from "#/lib/session";

/** The header's way in and out. Nothing at all while membership is off. */
export function AccountNav() {
	const { data: enabled } = useQuery(membershipQuery());
	return enabled ? <Account /> : null;
}

function Account() {
	const { session, setSession } = useSession();
	const [failed, setFailed] = useState(false);

	async function logout() {
		setFailed(false);
		const result = await browserAuth().logout();
		if (result.status === "anonymous") setSession(result);
		else setFailed(true);
	}

	return (
		<nav
			aria-label={messages.auth.account}
			className="flex min-h-9 flex-wrap items-center gap-3 text-sm"
		>
			{session?.status === "authenticated" ? (
				<>
					<Link to="/hesap" className="break-all underline">
						{session.email}
					</Link>
					<Link to="/favoriler" search={{}} className="underline">
						{messages.favorites.heading}
					</Link>
					<Link to="/listeler" search={{}} className="underline">
						{messages.lists.heading}
					</Link>
					<Button type="button" variant="outline" size="sm" onClick={logout}>
						{messages.auth.logout}
					</Button>
					{failed && <span role="alert">{messages.auth.logoutFailed}</span>}
				</>
			) : session ? (
				<>
					<Link to="/giris" className="underline">
						{messages.auth.login}
					</Link>
					<Link to="/kayit" className="underline">
						{messages.auth.signup}
					</Link>
				</>
			) : null}
		</nav>
	);
}
