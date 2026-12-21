import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Sheet } from "#/components/box";
import { Pager, RecordRows } from "#/components/record-list";
import { Button } from "#/components/ui/button";
import { useFavorites, useToggleFavorite } from "#/lib/api/member-queries";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/profil/")({ component: Saved });

function Saved() {
	const [page, setPage] = useState(1);
	const { data, isError, isPending } = useFavorites(page);
	const toggle = useToggleFavorite();

	return (
		<Sheet id="saved-heading" label={messages.profile.tabs.saved}>
			{isPending ? (
				<p>{messages.loading}</p>
			) : isError || !data ? (
				<p role="alert">{messages.failed}</p>
			) : data.results.length === 0 ? (
				<p>{messages.profile.savedEmpty}</p>
			) : (
				<>
					<RecordRows
						rows={data.results}
						action={(row) => (
							<Button
								variant="outline"
								size="sm"
								disabled={toggle.isPending}
								onClick={() => toggle.mutate({ code: row.code, saved: true })}
							>
								{messages.profile.remove}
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
		</Sheet>
	);
}
