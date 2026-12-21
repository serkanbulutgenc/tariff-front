import { createFileRoute, Link } from "@tanstack/react-router";
import { Comb, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { actions, useMock } from "#/lib/mock/store";

export const Route = createFileRoute("/profil/")({ component: Saved });

function Saved() {
	const { saved } = useMock();
	return (
		<Sheet id="saved-heading" label={messages.profile.tabs.saved}>
			{saved.length === 0 ? (
				<p>{messages.profile.savedEmpty}</p>
			) : (
				<ul className="divide-y divide-border">
					{saved.map((code) => (
						<li
							key={code}
							className="flex flex-wrap items-center justify-between gap-3 py-2"
						>
							<Link to="/tarife/$kod" params={{ kod: code }} aria-label={code}>
								<Comb code={code} />
							</Link>
							<Button
								variant="outline"
								size="sm"
								onClick={() => actions.toggleSaved(code)}
							>
								{messages.profile.remove}
							</Button>
						</li>
					))}
				</ul>
			)}
		</Sheet>
	);
}
