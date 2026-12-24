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

const trigger =
	"flex size-9 items-center justify-center rounded-md border border-input outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent";

/** The header's account menu. Nothing at all while membership is off. */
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

	// Until the session is known, keep the room it will take.
	if (!session) return <div aria-hidden="true" className="size-9" />;

	if (session.status === "authenticated") {
		return (
			<div className="flex items-center gap-3">
				{failed && (
					<span role="alert" className="text-sm">
						{messages.auth.logoutFailed}
					</span>
				)}
				<DropdownMenu>
					<DropdownMenuTrigger
						className={cn(
							trigger,
							"bg-copy-blue font-mono text-base font-bold uppercase",
						)}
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

	// A visitor: the same place, with the ways in.
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				className={cn(trigger, "hover:bg-accent")}
				aria-label={messages.nav.visitorMenu}
			>
				<UserRound aria-hidden="true" className="size-5" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-56">
				<DropdownMenuItem asChild>
					<Link to="/giris">
						<LogIn aria-hidden="true" />
						{messages.auth.login}
					</Link>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<Link to="/kayit">
						<UserPlus aria-hidden="true" />
						{messages.auth.signup}
					</Link>
				</DropdownMenuItem>
				{VISITOR_RECENTS_ENABLED && (
					<>
						<DropdownMenuSeparator />
						<DropdownMenuItem asChild>
							<Link to="/son-ziyaretler" search={{}}>
								<History aria-hidden="true" />
								{messages.recent.heading}
							</Link>
						</DropdownMenuItem>
					</>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
