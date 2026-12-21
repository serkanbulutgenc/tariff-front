import { createFileRoute } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Field, Sheet } from "#/components/box";
import { Pager, RecordRows } from "#/components/record-list";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	useListActions,
	useListEntries,
	useLists,
} from "#/lib/api/member-queries";
import type { components } from "#/lib/api/schema.gen";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/profil/listeler")({ component: Lists });

const text = messages.profile;

function Lists() {
	const id = useId();
	const { data, isError, isPending } = useLists();
	const { create } = useListActions();
	const [name, setName] = useState("");

	return (
		<>
			<Sheet id={`${id}-new`} label={text.newList} copy="green">
				<form
					className="flex flex-wrap items-end gap-3"
					onSubmit={(event) => {
						event.preventDefault();
						if (!name.trim()) return;
						create.mutate(name.trim(), { onSuccess: () => setName("") });
					}}
				>
					<div className="min-w-[14rem] flex-1">
						<Field label={text.listName} htmlFor={`${id}-name`}>
							<Input
								id={`${id}-name`}
								value={name}
								maxLength={60}
								onChange={(event) => setName(event.target.value)}
							/>
						</Field>
					</div>
					<Button type="submit" disabled={create.isPending}>
						{text.createList}
					</Button>
				</form>
				{create.isError && (
					<p role="alert" className="mt-2 font-semibold text-destructive">
						{messages.failed}
					</p>
				)}
			</Sheet>
			{isPending ? (
				<p>{messages.loading}</p>
			) : isError || !data ? (
				<p role="alert">{messages.failed}</p>
			) : data.results.length === 0 ? (
				<p>{text.listsEmpty}</p>
			) : (
				data.results.map((list) => <ListSheet key={list.id} list={list} />)
			)}
		</>
	);
}

function ListSheet({ list }: { list: components["schemas"]["SavedList"] }) {
	const [page, setPage] = useState(1);
	const { data } = useListEntries(list.id, page);
	const { remove, removeEntry } = useListActions();

	return (
		<Sheet
			id={`list-${list.id}`}
			label={list.name}
			aside={
				<span className="font-mono text-xs normal-case tab-nums">
					{list.entry_count} {text.codes}
				</span>
			}
		>
			{!data ? (
				<p className="text-sm text-muted-foreground">{messages.loading}</p>
			) : data.results.length === 0 ? (
				<p className="text-sm text-muted-foreground">{text.listEmpty}</p>
			) : (
				<>
					<RecordRows
						rows={data.results}
						action={(row) => (
							<Button
								variant="outline"
								size="sm"
								onClick={() =>
									removeEntry.mutate({ listId: list.id, code: row.code })
								}
							>
								{text.remove}
							</Button>
						)}
					/>
					<Pager
						page={page}
						count={data.count}
						pageSize={data.page_size}
						onPage={setPage}
					/>
				</>
			)}
			{/* Deleting is set apart from the rows above it. */}
			<div className="mt-8 border-t border-border pt-4">
				<Button
					variant="destructive"
					size="sm"
					disabled={remove.isPending}
					onClick={() => remove.mutate(list.id)}
				>
					{text.deleteList}
				</Button>
			</div>
		</Sheet>
	);
}
