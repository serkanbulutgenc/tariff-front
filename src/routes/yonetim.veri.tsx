import { createFileRoute } from "@tanstack/react-router";
import { Sheet } from "#/components/box";
import { useTariffOverview } from "#/lib/api/admin-queries";
import { formatDateTime } from "#/lib/format";
import { messages } from "#/lib/messages";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/yonetim/veri")({ component: Data });

const t = messages.admin.data;

function Data() {
	const { data, isError, isPending } = useTariffOverview();

	if (isPending) return <p>{messages.loading}</p>;
	if (isError || !data) return <p role="alert">{messages.failed}</p>;

	return (
		<>
			<Sheet id="editions" label={messages.admin.tabs.data} copy="green">
				<p className="max-w-[65ch] text-sm">{t.editionsNote}</p>
				<table className="mt-4 w-full max-w-lg text-left text-sm">
					<thead>
						<tr className="border-b border-input">
							<th scope="col" className="py-2 pr-3">
								{t.year}
							</th>
							<th scope="col" className="py-2">
								{t.status}
							</th>
						</tr>
					</thead>
					<tbody>
						{data.editions.map((edition) => (
							<tr key={edition.year} className="border-b border-border">
								<th scope="row" className="py-2 pr-3 font-mono text-base">
									{edition.year}
								</th>
								<td className="py-2">
									<span
										className={cn(
											"rounded-sm border px-1.5 py-0.5 text-xs font-bold",
											edition.is_current
												? "border-primary text-primary"
												: "border-input text-muted-foreground",
										)}
									>
										{edition.is_current
											? t.current
											: edition.published
												? t.published
												: t.unpublished}
									</span>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</Sheet>
			<Sheet id="jobs" label={t.jobs}>
				{data.jobs.length === 0 ? (
					<p>{t.noJobs}</p>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[32rem] text-left text-sm">
							<thead>
								<tr className="border-b border-input">
									<th scope="col" className="py-2 pr-3">
										{t.job}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t.year}
									</th>
									<th scope="col" className="py-2 pr-3">
										{t.state}
									</th>
									<th scope="col" className="py-2">
										{t.created}
									</th>
								</tr>
							</thead>
							<tbody>
								{data.jobs.map((job) => (
									<tr key={job.id} className="border-b border-border">
										<th
											scope="row"
											className="py-2 pr-3 font-mono text-xs font-normal"
										>
											{job.kind}
										</th>
										<td className="py-2 pr-3 font-mono">{job.year}</td>
										<td className="py-2 pr-3">{job.state}</td>
										<td className="py-2 whitespace-nowrap">
											{formatDateTime(job.created_at)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</Sheet>
		</>
	);
}
