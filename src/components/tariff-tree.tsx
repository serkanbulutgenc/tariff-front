import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "#/components/ui/button";
import { nodeQuery, sectionQuery } from "#/lib/api/queries";
import { messages } from "#/lib/messages";
import { type Child, formatCode } from "#/lib/tariff";
import { sectionKey, sectionNoOf } from "#/lib/tree";
import { cn } from "#/lib/utils";

type Tree = {
	open: ReadonlySet<string>;
	/** `rows` are the branch's loaded rows: closing it needs them. */
	toggle: (key: string, rows: Child[]) => void;
};

/** The Tarife Ağacı from the Bölüm down; a branch loads when it is opened. */
export function TariffTree({
	sections,
	...tree
}: Tree & { sections: { no: number; name: string }[] }) {
	const queryClient = useQueryClient();

	return (
		<ul className="divide-y divide-border">
			{sections.map((section) => {
				const key = sectionKey(section.no);
				const label = `${messages.tariff.section} ${section.no}`;
				return (
					<li key={section.no} className="py-1">
						<Row
							branch={key}
							open={tree.open.has(key)}
							onToggle={() =>
								tree.toggle(
									key,
									queryClient.getQueryData(sectionQuery(section.no).queryKey)
										?.children ?? [],
								)
							}
							detail={
								<Link
									to="/bolum/$no"
									params={{ no: String(section.no) }}
									className={detailClass}
									aria-label={`${messages.tarifeIndex.detail}: ${label}`}
								>
									{messages.tarifeIndex.detail}
								</Link>
							}
						>
							<span className="min-w-[5.5rem] text-xs font-bold tracking-[0.06em] text-muted-foreground uppercase sm:pt-1">
								{messages.tariff.section}{" "}
								<span className="tab-nums text-foreground">{section.no}</span>
							</span>{" "}
							<span className="min-w-0 flex-1 basis-48 font-semibold text-pretty">
								{section.name}
							</span>
						</Row>
						{tree.open.has(key) && <Branch branch={key} tree={tree} />}
					</li>
				);
			})}
		</ul>
	);
}

const detailClass =
	"shrink-0 rounded-md border border-input bg-card px-2.5 py-1 text-sm font-semibold hover:bg-accent";

/** One row: what opens it, and beside that the way to its detail page. */
function Row({
	branch,
	open,
	onToggle,
	detail,
	children,
}: {
	branch: string;
	open: boolean;
	/** Absent for a row with nothing under it. */
	onToggle?: () => void;
	detail: ReactNode;
	children: ReactNode;
}) {
	// Wide enough for a 12-digit Kod: where a deep row has no room for that and the
	// link beside it, the link takes its own line.
	const textClass =
		"flex min-w-0 flex-[1_1_12.5rem] gap-2 rounded-md px-1 py-1.5";
	const text = (
		<span className="flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-0.5">
			{children}
		</span>
	);

	return (
		<div className="flex flex-wrap items-start gap-x-2">
			{onToggle ? (
				<button
					type="button"
					className={cn(textClass, "text-left hover:bg-accent")}
					aria-expanded={open}
					aria-controls={open ? `branch-${branch}` : undefined}
					onClick={onToggle}
				>
					<ChevronRight
						aria-hidden="true"
						className={cn(
							"size-4 shrink-0 translate-y-1 text-muted-foreground transition-transform motion-reduce:transition-none",
							open && "rotate-90",
						)}
					/>
					{text}
				</button>
			) : (
				<div className={textClass}>
					<span className="size-4 shrink-0" />
					{text}
				</div>
			)}
			<div className="ml-auto py-0.5">{detail}</div>
		</div>
	);
}

/** The rows under an open Bölüm or Kod, with their own loading and failure. */
function Branch({ branch, tree }: { branch: string; tree: Tree }) {
	const no = sectionNoOf(branch);
	const section = useQuery({ ...sectionQuery(no ?? 0), enabled: no !== null });
	const node = useQuery({ ...nodeQuery(branch), enabled: no === null });
	const { data, isError, isFetching, refetch } = no === null ? node : section;

	return (
		<div
			id={`branch-${branch}`}
			className="ml-1.5 border-l border-border pl-1 sm:ml-3 sm:pl-4"
		>
			{data ? (
				<Rows rows={data.children} tree={tree} />
			) : isError && !isFetching ? (
				<div role="alert" className="flex flex-wrap items-center gap-3 py-2">
					<p>{messages.tarifeIndex.loadFailed}</p>
					<Button variant="outline" size="sm" onClick={() => refetch()}>
						{messages.error.retry}
					</Button>
				</div>
			) : (
				<output className="block py-2 text-sm text-muted-foreground">
					{messages.tarifeIndex.loading}
				</output>
			)}
		</div>
	);
}

function Rows({ rows, tree }: { rows: Child[]; tree: Tree }) {
	return (
		<ul className="divide-y divide-border">
			{rows.map((row, index) => (
				// Grouping rows have no identity besides their position.
				<li key={row.code ?? `grouping-${index}`} className="py-1">
					{row.code === null ? (
						<>
							<span className="block px-1 py-1.5 pl-7 font-semibold">
								{row.name}
							</span>
							{row.children.length > 0 && (
								<div className="ml-1.5 border-l border-border pl-1 sm:ml-3 sm:pl-4">
									<Rows rows={row.children} tree={tree} />
								</div>
							)}
						</>
					) : (
						<NodeRow code={row.code} row={row} tree={tree} />
					)}
				</li>
			))}
		</ul>
	);
}

function NodeRow({
	code,
	row,
	tree,
}: {
	code: string;
	row: Child;
	tree: Tree;
}) {
	const open = !row.is_leaf && tree.open.has(code);

	return (
		<>
			<Row
				branch={code}
				open={open}
				onToggle={row.is_leaf ? undefined : () => tree.toggle(code, [])}
				detail={
					<Link
						to="/tarife/$kod"
						params={{ kod: code }}
						className={detailClass}
						aria-label={`${messages.tarifeIndex.detail}: ${formatCode(code)}`}
					>
						{messages.tarifeIndex.detail}
					</Link>
				}
			>
				<span className="min-w-[8.5rem] font-mono font-bold">
					{formatCode(code)}
				</span>{" "}
				<span className="min-w-0 flex-1 basis-48">{row.name}</span>
			</Row>
			{open && <Branch branch={code} tree={tree} />}
		</>
	);
}
