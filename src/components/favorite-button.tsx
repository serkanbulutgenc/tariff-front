import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import {
	browserFavorites,
	favoriteCodesKey,
	favoriteCodesQuery,
	favoritesKey,
} from "#/lib/favorites";
import type { MeResult } from "#/lib/me";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { sessionKey, useSession } from "#/lib/session";

/**
 * The star of a Kodlu Düğüm's page. It appears in the browser only, so the
 * server renders the same page for everyone; nothing while membership is off.
 */
export function FavoriteButton({ code }: { code: string }) {
	const { data: enabled } = useQuery(membershipQuery());
	// Keyed: what was said about one Kod is not said about the next.
	return enabled ? <ForSession key={code} code={code} /> : null;
}

function ForSession({ code }: { code: string }) {
	const { session } = useSession();
	switch (session?.status) {
		case "authenticated":
			return <MemberStar code={code} email={session.email} />;
		case "anonymous":
		case "verify":
		case "totp":
			return <GuestStar />;
		default:
			return null;
	}
}

/** A Ziyaretçi's star invites them to get a Hesap. */
function GuestStar() {
	const [invited, setInvited] = useState(false);

	return (
		<div className="contents">
			<Button
				type="button"
				variant="outline"
				size="sm"
				aria-expanded={invited}
				onClick={() => setInvited(true)}
			>
				<Star aria-hidden="true" />
				{messages.favorites.add}
			</Button>
			<output className={invited ? "mt-2 block w-full text-sm" : "w-full"}>
				{invited && (
					<>
						{messages.favorites.invite}{" "}
						<Link to="/kayit" className="underline">
							{messages.auth.signup}
						</Link>
						{" · "}
						<Link to="/giris" className="underline">
							{messages.auth.login}
						</Link>
					</>
				)}
			</output>
		</div>
	);
}

function MemberStar({ code, email }: { code: string; email: string }) {
	const queryClient = useQueryClient();
	const { data, refetch } = useQuery(favoriteCodesQuery(email));
	const [busy, setBusy] = useState(false);
	const [problem, setProblem] = useState("");
	const codes = data?.status === "ok" ? data.data : undefined;
	const starred = codes?.includes(code) ?? false;
	const ended = data?.status === "anonymous";

	useEffect(() => {
		// The Oturum is over: ask again who this is.
		if (ended) queryClient.invalidateQueries({ queryKey: sessionKey });
	}, [ended, queryClient]);

	async function toggle() {
		setBusy(true);
		setProblem("");
		const client = browserFavorites();
		const result = starred ? await client.remove(code) : await client.add(code);
		if (result.status === "ok") {
			queryClient.setQueryData<MeResult<string[]>>(
				favoriteCodesKey(email),
				(old) =>
					old?.status === "ok"
						? {
								status: "ok",
								data: starred
									? old.data.filter((other) => other !== code)
									: [code, ...old.data],
							}
						: old,
			);
			await queryClient.invalidateQueries({ queryKey: favoritesKey(email) });
		} else if (result.status === "anonymous") {
			await queryClient.invalidateQueries({ queryKey: sessionKey });
		} else {
			setProblem(
				result.status === "limit" ? result.message : messages.favorites.failed,
			);
		}
		setBusy(false);
	}

	return (
		<div className="contents">
			<Button
				type="button"
				variant="outline"
				size="sm"
				aria-pressed={starred}
				disabled={busy || !codes}
				onClick={toggle}
			>
				<Star aria-hidden="true" className={starred ? "fill-current" : ""} />
				{starred ? messages.favorites.added : messages.favorites.add}
			</Button>
			{data?.status === "error" && (
				<p role="alert" className="mt-2 w-full text-sm">
					{messages.favorites.unavailable}{" "}
					<button type="button" className="underline" onClick={() => refetch()}>
						{messages.error.retry}
					</button>
				</p>
			)}
			{problem && (
				<p role="alert" className="mt-2 w-full text-sm font-medium">
					{problem}
				</p>
			)}
		</div>
	);
}
