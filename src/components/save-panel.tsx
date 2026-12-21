import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, linkClass, Sheet, selectClass } from "#/components/box";
import { Button } from "#/components/ui/button";
import {
	useFavoriteCodes,
	useListActions,
	useLists,
	useToggleFavorite,
} from "#/lib/api/member-queries";
import { useAuth, useHydrated } from "#/lib/auth/store";
import { messages } from "#/lib/messages";

/** Save a GTİP and file it in a list; for signed-in members. */
export function SavePanel({ code }: { code: string }) {
	const hydrated = useHydrated();
	const { token, pending } = useAuth();
	const signedIn = hydrated && token !== null && !pending;

	return (
		<Sheet id="save-heading" label={messages.save.panel} copy="blue">
			{signedIn ? (
				<Actions code={code} />
			) : (
				<p className="text-sm">
					<Link to="/giris" className={linkClass}>
						{messages.save.loginNeeded}
					</Link>
				</p>
			)}
		</Sheet>
	);
}

function Actions({ code }: { code: string }) {
	const id = useId();
	const favorites = useFavoriteCodes();
	const toggle = useToggleFavorite();
	const lists = useLists();
	const { add } = useListActions();
	const [listId, setListId] = useState("");
	const saved = favorites.data?.has(code) ?? false;
	const failed = toggle.isError || add.isError || favorites.isError;

	return (
		<div className="space-y-4">
			<Button
				type="button"
				variant={saved ? "outline" : "default"}
				aria-pressed={saved}
				disabled={toggle.isPending || favorites.isPending}
				onClick={() => toggle.mutate({ code, saved })}
			>
				{saved ? messages.save.saved : messages.save.save}
			</Button>
			{lists.data && lists.data.results.length > 0 ? (
				<form
					className="space-y-2"
					onSubmit={(event) => {
						event.preventDefault();
						if (listId) add.mutate({ listId, code });
					}}
				>
					<Field label={messages.save.list} htmlFor={`${id}-list`}>
						<select
							id={`${id}-list`}
							className={selectClass}
							value={listId}
							onChange={(event) => setListId(event.target.value)}
						>
							<option value="">{messages.save.addToList}</option>
							{lists.data.results.map((list) => (
								<option key={list.id} value={list.id}>
									{list.name}
								</option>
							))}
						</select>
					</Field>
					<Button type="submit" variant="outline" size="sm" disabled={!listId}>
						{messages.save.add}
					</Button>
					{add.isSuccess && (
						<output className="ml-2 text-sm font-semibold">
							{messages.save.added}
						</output>
					)}
				</form>
			) : (
				lists.isSuccess && (
					<p className="text-sm text-muted-foreground">
						{messages.save.noLists}
					</p>
				)
			)}
			{failed && (
				<p role="alert" className="text-sm font-semibold text-destructive">
					{messages.save.failed}
				</p>
			)}
		</div>
	);
}
