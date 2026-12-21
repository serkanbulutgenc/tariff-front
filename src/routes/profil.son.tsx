import { createFileRoute } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { RecordRows } from "#/components/record-list";
import { Button } from "#/components/ui/button";
import { useRecent, useRecentActions } from "#/lib/api/member-queries";
import { messages } from "#/lib/messages";

export const Route = createFileRoute("/profil/son")({ component: Recent });

function Recent() {
	const { data, isError, isPending } = useRecent();
	const { clear } = useRecentActions();
	const text = messages.profile;

	return (
		<Sheet
			id="recent-heading"
			label={text.tabs.recent}
			aside={
				data &&
				data.results.length > 0 && (
					<Button
						variant="outline"
						size="xs"
						disabled={clear.isPending}
						onClick={() => clear.mutate()}
					>
						{text.recentClear}
					</Button>
				)
			}
		>
			<p className="mb-3 text-sm text-muted-foreground">{text.recentNote}</p>
			{isPending ? (
				<p>{messages.loading}</p>
			) : isError || !data ? (
				<p role="alert">{messages.failed}</p>
			) : data.results.length === 0 ? (
				<p>{text.recentEmpty}</p>
			) : (
				<RecordRows rows={data.results} />
			)}
		</Sheet>
	);
}
