import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	Heart,
	History,
	ListChecks,
	LogIn,
	LogOut,
	UserPlus,
	UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { roleOf, VISITOR_RECENTS_ENABLED } from "#/lib/recent";
import { browserRecents } from "#/lib/recents";
import { browserAuth, useSession } from "#/lib/session";
import { cn } from "#/lib/utils";

/**
 * The header's way in and out. Nothing at all while membership is off.
 *
 * "bar" is the header itself; "menu" is the phone menu, where a visitor's
 * Giriş and Kayıt live because the bar has no room for them.
 */
export function AccountNav({
	placement = "bar",
}: {
	placement?: "bar" | "menu";
}) {
	const { data: enabled } = useQuery(membershipQuery());
	return enabled ? <Account placement={placement} /> : null;
}

function Account({ placement }: { placement: "bar" | "menu" }) {
	const { session, setSession } = useSession();
	const [failed, setFailed] = useState(false);
	const role = roleOf(session?.status);
	// The header is on every page, so a login is seen wherever it happens.
	useEffect(() => {
		if (role && placement === "bar") browserRecents().session(role);
	}, [role, placement]);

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

	// Until the session is known, keep the room it will take.
	if (!session) {
		return placement === "bar" ? (
			<div aria-hidden="true" className="h-9 w-9 sm:w-36" />
		) : null;
	}

	if (session.status === "authenticated") {
		if (placement === "menu") return null;
		return (
			<div className="flex items-center gap-3">
				{failed && (
					<span role="alert" className="text-sm">
						{messages.auth.logoutFailed}
					</span>
				)}
				<DropdownMenu>
					<DropdownMenuTrigger
						className="flex size-9 items-center justify-center rounded-md border border-input bg-copy-blue font-mono text-base font-bold uppercase outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent"
						aria-label={`${messages.nav.account}: ${session.email}`}
					>
						<span aria-hidden="true">{session.email.slice(0, 1)}</span>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="min-w-56">
						<DropdownMenuLabel>
							<span className="block text-xs text-muted-foreground">
								{messages.nav.signedInAs}
							</span>
							<span className="block font-semibold break-all">
								{session.email}
							</span>
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<DropdownMenuItem asChild>
							<Link to="/hesap">
								<UserRound aria-hidden="true" />
								{messages.auth.account}
							</Link>
						</DropdownMenuItem>
						<DropdownMenuItem asChild>
							<Link to="/favoriler" search={{}}>
								<Heart aria-hidden="true" />
								{messages.favorites.heading}
							</Link>
						</DropdownMenuItem>
						<DropdownMenuItem asChild>
							<Link to="/son-ziyaretler" search={{}}>
								<History aria-hidden="true" />
								{messages.recent.heading}
							</Link>
						</DropdownMenuItem>
						<DropdownMenuItem asChild>
							<Link to="/listeler" search={{}}>
								<ListChecks aria-hidden="true" />
								{messages.lists.heading}
							</Link>
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem onSelect={logout}>
							<LogOut aria-hidden="true" />
							{messages.auth.logout}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		);
	}

	// A visitor. Giriş and Kayıt sit in the menu below sm; Son Ziyaretler has
	// no room in the bar until md, so it sits in the menu until then.
	return (
		<>
			{VISITOR_RECENTS_ENABLED && (
				<Link
					to="/son-ziyaretler"
					search={{}}
					className={cn(
						"rounded-md px-3 py-2 text-sm font-semibold underline-offset-4 hover:underline",
						placement === "bar" && "max-md:hidden",
					)}
				>
					{messages.recent.heading}
				</Link>
			)}
			<div
				className={
					placement === "bar"
						? "hidden items-center gap-3 sm:flex"
						: "flex flex-wrap items-center gap-3 sm:hidden"
				}
			>
				<Link
					to="/giris"
					className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold underline-offset-4 hover:underline"
				>
					<LogIn aria-hidden="true" className="size-4" />
					{messages.auth.login}
				</Link>
				<Button asChild size="sm" className="h-9">
					<Link to="/kayit">
						<UserPlus aria-hidden="true" />
						{messages.auth.signup}
					</Link>
				</Button>
			</div>
		</>
	);
}
