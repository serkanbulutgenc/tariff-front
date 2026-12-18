import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { roleOf, VISITOR_RECENTS_ENABLED } from "#/lib/recent";
import { browserRecents } from "#/lib/recents";
import { browserAuth, useSession } from "#/lib/session";

/** The header's way in and out. Nothing at all while membership is off. */
export function AccountNav() {
	const { data: enabled } = useQuery(membershipQuery());
	return enabled ? <Account /> : null;
}

function Account() {
	const { session, setSession } = useSession();
	const [failed, setFailed] = useState(false);
	const role = roleOf(session?.status);
	// The header is on every page, so a login is seen wherever it happens.
	useEffect(() => {
		if (role) browserRecents().session(role);
	}, [role]);

	async function logout() {
		setFailed(false);
		// While the token still works.
		await browserRecents().flush();
		const result = await browserAuth().logout();
		if (result.status === "anonymous") {
			browserRecents().forgetVisitor();
			setSession(result);
		} else setFailed(true);
	}

	const recentLink = (
		<Link to="/son-ziyaretler" search={{}} className="underline">
			{messages.recent.heading}
		</Link>
	);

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
					{recentLink}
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
					{VISITOR_RECENTS_ENABLED && recentLink}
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
