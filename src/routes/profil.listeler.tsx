import { createFileRoute, Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Comb, labelClass, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";
import { actions, useMock } from "#/lib/mock/store";

export const Route = createFileRoute("/profil/listeler")({ component: Lists });

function Lists() {
	const { lists } = useMock();
	const id = useId();
	const [name, setName] = useState("");
	const text = messages.profile;

	return (
		<>
			<Sheet id={`${id}-new`} label={text.newList} copy="green">
				<form
					className="flex flex-wrap items-end gap-3"
					onSubmit={(event) => {
						event.preventDefault();
						if (!name.trim()) return;
						actions.createList(name);
						setName("");
					}}
				>
					<div className="min-w-[14rem] flex-1">
						<label htmlFor={`${id}-name`} className={labelClass}>
							{text.listName}
						</label>
						<Input
							id={`${id}-name`}
							value={name}
							maxLength={60}
							onChange={(event) => setName(event.target.value)}
						/>
					</div>
					<Button type="submit">{text.createList}</Button>
				</form>
			</Sheet>
			{lists.length === 0 ? (
				<p>{text.listsEmpty}</p>
			) : (
				lists.map((list) => (
					<Sheet
						key={list.id}
						id={`list-${list.id}`}
						label={list.name}
						aside={
							<span className="font-mono text-xs normal-case tab-nums">
								{list.codes.length} {text.codes}
							</span>
						}
					>
						{list.codes.length === 0 ? (
							<p className="text-sm text-muted-foreground">{text.listEmpty}</p>
						) : (
							<ul className="divide-y divide-border">
								{list.codes.map((code) => (
									<li
										key={code}
										className="flex flex-wrap items-center justify-between gap-3 py-2"
									>
										<Link
											to="/tarife/$kod"
											params={{ kod: code }}
											aria-label={code}
										>
											<Comb code={code} />
										</Link>
										<Button
											variant="outline"
											size="sm"
											onClick={() => actions.toggleInList(list.id, code)}
										>
											{text.remove}
										</Button>
									</li>
								))}
							</ul>
						)}
						{/* Deleting is set apart from the rows above it. */}
						<div className="mt-8 border-t border-border pt-4">
							<Button
								variant="destructive"
								size="sm"
								onClick={() => actions.deleteList(list.id)}
							>
								{text.deleteList}
							</Button>
						</div>
					</Sheet>
				))
			)}
		</>
	);
}
