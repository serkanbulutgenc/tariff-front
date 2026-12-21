import { createFileRoute } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Sheet } from "#/components/box";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { messages } from "#/lib/messages";
import { formatDate } from "#/lib/mock/format";
import { actions, useMock } from "#/lib/mock/store";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/yonetim/kullanicilar")({
	component: Users,
});

function Users() {
	const { users, session } = useMock();
	const id = useId();
	const [query, setQuery] = useState("");
	const t = messages.admin.users;
	const q = query.trim().toLocaleLowerCase("tr");
	const shown = users.filter(
		(u) =>
			!q || u.name.toLocaleLowerCase("tr").includes(q) || u.email.includes(q),
	);

	return (
		<Sheet id={`${id}-h`} label={messages.admin.tabs.users}>
			<div className="mb-4 max-w-sm">
				<label htmlFor={`${id}-q`} className="sr-only">
					{t.search}
				</label>
				<Input
					id={`${id}-q`}
					type="search"
					placeholder={t.search}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
			</div>
			<div className="overflow-x-auto">
				<table className="w-full min-w-[42rem] text-left text-sm">
					<thead>
						<tr className="border-b border-input">
							<th scope="col" className="py-2 pr-3">
								{t.name}
							</th>
							<th scope="col" className="py-2 pr-3">
								{t.role}
							</th>
							<th scope="col" className="py-2 pr-3">
								{t.status}
							</th>
							<th scope="col" className="py-2 pr-3">
								{t.joined}
							</th>
							<th scope="col" className="py-2 pr-3 text-right">
								{t.saved}
							</th>
							<th scope="col" className="py-2">
								<span className="sr-only">{messages.admin.posts.actions}</span>
							</th>
						</tr>
					</thead>
					<tbody>
						{shown.map((user) => (
							<tr key={user.id} className="border-b border-border">
								<th scope="row" className="py-2 pr-3 font-normal">
									<span className="block font-semibold">{user.name}</span>
									<span className="font-mono text-xs text-muted-foreground">
										{user.email}
									</span>
								</th>
								<td className="py-2 pr-3">
									{user.role === "admin" ? t.admin : t.user}
								</td>
								<td className="py-2 pr-3">
									<span
										className={cn(
											"rounded-sm border px-1.5 py-0.5 text-xs font-bold",
											user.status === "active"
												? "border-primary text-primary"
												: "border-destructive text-destructive",
										)}
									>
										{user.status === "active" ? t.active : t.disabled}
									</span>
								</td>
								<td className="py-2 pr-3 whitespace-nowrap">
									{formatDate(user.joinedAt)}
								</td>
								<td className="py-2 pr-3 text-right font-mono tab-nums">
									{user.savedCount}
								</td>
								<td className="py-2 text-right">
									{user.email !== session?.email && (
										<Button
											variant="outline"
											size="sm"
											onClick={() =>
												actions.setUserStatus(
													user.id,
													user.status === "active" ? "disabled" : "active",
												)
											}
										>
											{user.status === "active" ? t.disable : t.enable}
										</Button>
									)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</Sheet>
	);
}
