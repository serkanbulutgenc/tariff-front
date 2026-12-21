import { Link } from "@tanstack/react-router";
import { linkClass, Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import { actions, useMock } from "#/lib/mock/store";

/** Save a GTİP and file it in a list; for registered users. */
export function SavePanel({ code }: { code: string }) {
	const { session, saved, lists } = useMock();
	const isSaved = saved.includes(code);

	return (
		<Sheet id="save-heading" label={messages.save.panel} copy="blue">
			{!session ? (
				<p className="text-sm">
					<Link to="/giris" className={linkClass}>
						{messages.save.loginNeeded}
					</Link>
				</p>
			) : (
				<div className="space-y-4">
					<Button
						type="button"
						variant={isSaved ? "outline" : "default"}
						aria-pressed={isSaved}
						onClick={() => actions.toggleSaved(code)}
					>
						{isSaved ? messages.save.saved : messages.save.save}
					</Button>
					<div>
						<h3 className="text-sm font-semibold">{messages.save.lists}</h3>
						{lists.length === 0 ? (
							<p className="mt-1 text-sm text-muted-foreground">
								{messages.save.noLists}
							</p>
						) : (
							<ul className="mt-2 space-y-2">
								{lists.map((list) => (
									<li key={list.id}>
										<label className="flex items-center gap-2 text-sm">
											<input
												type="checkbox"
												className="size-4 accent-primary"
												checked={list.codes.includes(code)}
												onChange={() => actions.toggleInList(list.id, code)}
											/>
											{list.name}
										</label>
									</li>
								))}
							</ul>
						)}
					</div>
				</div>
			)}
		</Sheet>
	);
}
