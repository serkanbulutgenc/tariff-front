import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { messages } from "#/lib/messages";
import {
	browserTarife,
	isActive,
	type TarifeJob,
	tarifeJobQuery,
	tarifeKey,
} from "#/lib/tarife";

const t = messages.tarife;

export function Problem({ error }: { error: Error | null }) {
	return error ? (
		<p role="alert" className="mt-2 text-sm font-medium">
			{error.message}
		</p>
	) : null;
}

/** A job's state at a glance: waiting is plain, running is filled, done is green, failed is red. */
const stateClass: Record<TarifeJob["state"], string> = {
	queued: "border-input bg-card text-foreground",
	running: "border-transparent bg-primary text-primary-foreground",
	succeeded: "border-transparent bg-copy-green text-foreground",
	failed: "border-destructive bg-card font-semibold text-destructive",
};

export const jobName = (job: TarifeJob) =>
	job.kind === "publish" || job.kind === "rollback"
		? `${t.kinds[job.kind]} ${job.year}`
		: `${t.kinds[job.kind]} ${job.year}, ${
				job.dry_run ? t.dryRunKind : t.importKind
			}`;

export function JobState({ job }: { job: TarifeJob }) {
	return (
		<span className="flex flex-col items-start gap-1">
			<Badge variant="outline" className={stateClass[job.state]}>
				{t.states[job.state]}
			</Badge>
			{job.step && isActive(job) && (
				<span className="text-sm">
					{t.step}: {job.step}
				</span>
			)}
			{job.error && (
				<span role="alert" className="text-sm">
					{job.error}
				</span>
			)}
			{job.dump && (
				<span className="text-sm break-all">
					{t.dump}: {job.dump}
				</span>
			)}
		</span>
	);
}

/** Only a job still waiting can be taken back. */
export function CancelJob({ job }: { job: TarifeJob }) {
	const queryClient = useQueryClient();
	const cancel = useMutation({
		mutationFn: () => browserTarife().cancel(job.id),
		onSettled: () => queryClient.invalidateQueries({ queryKey: tarifeKey }),
	});
	if (job.state !== "queued") return null;
	return (
		<>
			<Button
				type="button"
				variant="outline"
				size="sm"
				disabled={cancel.isPending}
				aria-label={`${t.cancel}: ${t.jobNo} #${job.id}`}
				onClick={() => cancel.mutate()}
			>
				{t.cancel}
			</Button>
			<Problem error={cancel.error} />
		</>
	);
}

export function Report({ id }: { id: number }) {
	const { data, error } = useQuery(tarifeJobQuery(id));

	return (
		<section className="mt-4" aria-label={`${t.reportOf} #${id}`}>
			<h3 className="font-semibold">
				{t.reportOf} ({t.jobNo} #{id})
			</h3>
			<Problem error={error} />
			{data && (
				<pre className="mt-2 max-h-96 overflow-auto rounded-md border p-3 text-sm whitespace-pre-wrap">
					{data.report || t.noReport}
				</pre>
			)}
		</section>
	);
}

/** The job of the step at hand: how it goes and, once over, what it found. */
export function CurrentJob({ job }: { job: TarifeJob }) {
	return (
		<div className="mt-4">
			<output
				aria-label={jobName(job)}
				className="flex flex-wrap items-start gap-3"
			>
				<span className="text-sm font-semibold">{jobName(job)}</span>
				<JobState job={job} />
			</output>
			<div className="mt-2">
				<CancelJob job={job} />
			</div>
			{job.has_report && !isActive(job) && <Report key={job.id} id={job.id} />}
		</div>
	);
}
