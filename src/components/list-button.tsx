import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ListPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import {
	browserLists,
	listsKey,
	listsQuery,
	type SavedList,
} from "#/lib/lists";
import { membershipQuery } from "#/lib/membership";
import { messages } from "#/lib/messages";
import { sessionKey, useSession } from "#/lib/session";

/**
 * Puts a Kodlu Düğüm into one of the Üye's Listeler. Like the star, it appears
 * in the browser only; a Ziyaretçi is invited by the star and by /listeler.
 */
export function ListButton({ code }: { code: string }) {
	const { data: enabled } = useQuery(membershipQuery());
	return enabled ? <ForSession key={code} code={code} /> : null;
}

function ForSession({ code }: { code: string }) {
	const { session } = useSession();
	return session?.status === "authenticated" ? (
		<Chooser code={code} email={session.email} />
	) : null;
}

function Chooser({ code, email }: { code: string; email: string }) {
	const [open, setOpen] = useState(false);

	return (
		<div className="contents">
			<Button
				type="button"
				variant="outline"
				size="sm"
				aria-expanded={open}
				onClick={() => setOpen(!open)}
			>
				<ListPlus aria-hidden="true" />
				{messages.lists.addTo}
			</Button>
			{open && <Choices code={code} email={email} />}
		</div>
	);
}

function Choices({ code, email }: { code: string; email: string }) {
	const queryClient = useQueryClient();
	const { data: result, refetch } = useQuery(listsQuery(email));
	const [busy, setBusy] = useState(false);
	const [done, setDone] = useState("");
	const [problem, setProblem] = useState("");
	const lists = result?.status === "ok" ? result.data.results : undefined;
	const ended = result?.status === "anonymous";

	useEffect(() => {
		// The Oturum is over: ask again who this is.
		if (ended) queryClient.invalidateQueries({ queryKey: sessionKey });
	}, [ended, queryClient]);

	async function add(list: SavedList) {
		setBusy(true);
		setDone("");
		setProblem("");
		const added = await browserLists().add(list.id, code);
		if (added.status === "ok") {
			setDone(`${list.name}: ${messages.lists.added}`);
		} else if (added.status === "limit") {
			setProblem(added.message);
		} else if (added.status === "error") {
			setProblem(messages.lists.failed);
		}
		// Also shows an ended Oturum, or a list deleted elsewhere.
		await queryClient.invalidateQueries({ queryKey: listsKey(email) });
		setBusy(false);
	}

	return (
		<div className="mt-2 w-full text-sm">
			{result?.status === "error" && (
				<p role="alert">
					{messages.lists.unavailable}{" "}
					<button type="button" className="underline" onClick={() => refetch()}>
						{messages.error.retry}
					</button>
				</p>
			)}
			{lists?.length === 0 && (
				<p>
					{messages.lists.none}{" "}
					<Link to="/listeler" search={{}} className="underline">
						{messages.lists.createOne}
					</Link>
				</p>
			)}
			<ul className="flex flex-wrap gap-2">
				{lists?.map((list) => (
					<li key={list.id}>
						<Button
							type="button"
							variant="secondary"
							size="sm"
							disabled={busy}
							onClick={() => add(list)}
						>
							{list.name}
						</Button>
					</li>
				))}
			</ul>
			<output className="mt-2 block">{done}</output>
			{problem && (
				<p role="alert" className="mt-2 font-medium">
					{problem}
				</p>
			)}
		</div>
	);
}
