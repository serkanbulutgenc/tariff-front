import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useRef } from "react";
import { Sheet } from "#/components/box";
import { itemLabel } from "#/components/panel/kalem-list";
import { Button } from "#/components/ui/button";
import {
	itemName,
	itemTreeQuery,
	keyOf,
	type ListSearch,
	type TreeRow,
} from "#/lib/kalemler";
import { messages } from "#/lib/messages";
import { closeBranch, openBranch, parseOpenKeys } from "#/lib/tree";
import { cn } from "#/lib/utils";

const t = messages.kalemler;

type Tree = {
	year: number;
	search: ListSearch;
	open: ReadonlySet<string>;
	toggle: (key: string) => void;
};

/**
 * The Tarife Ağacı of one edition: a branch loads when it is opened, and an
 * item's name opens its edit page. The open branches are in the address, so
 * that Back finds them again.
 */
export function KalemTree({
	year,
	search,
}: {
	year: number;
	search: ListSearch;
}) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const open = new Set(parseOpenKeys(search.acik));
	const root = useRef<HTMLDivElement>(null);
	const { data } = useQuery(itemTreeQuery(year, null));

	// Opening and closing add no history step.
	const show = (acik: string | undefined) =>
		navigate({
			to: "/yonetim/kalemler",
			search: { yil: year, acik },
			replace: true,
			resetScroll: false,
		});
	const toggle = (key: string) =>
		show(
			open.has(key)
				? closeBranch(
						search.acik,
						key,
						queryClient.getQueryData(itemTreeQuery(year, key).queryKey)?.rows ??
							[],
					)
				: openBranch(search.acik, key),
		);

	return (
		<Sheet id="kalem-tree" label={t.tree} className="mt-6">
			{data && !data.editable && (
				<p className="text-sm font-medium">{t.readOnly}</p>
			)}
			{open.size > 0 && (
				<Button
					variant="outline"
					size="sm"
					onClick={() => {
						// This button goes away: keep the keyboard in the tree.
						root.current?.querySelector("button")?.focus();
						show(undefined);
					}}
				>
					{t.collapseAll}
				</Button>
			)}
			<div ref={root} className="mt-2">
				<Branch branch={null} tree={{ year, search, open, toggle }} />
			</div>
		</Sheet>
	);
}

/** The rows under the root or an open item, with their own loading and failure. */
function Branch({ branch, tree }: { branch: string | null; tree: Tree }) {
	const { data, error, isFetching, refetch } = useQuery(
		itemTreeQuery(tree.year, branch),
	);

	if (data) {
		return <Rows rows={data.rows} editable={data.editable} tree={tree} />;
	}
	return error && !isFetching ? (
		<div role="alert" className="flex flex-wrap items-center gap-3 py-2">
			<p>{error.message}</p>
			<Button variant="outline" size="sm" onClick={() => refetch()}>
				{messages.error.retry}
			</Button>
		</div>
	) : (
		<output className="block py-2 text-sm text-muted-foreground">
			{t.loading}
		</output>
	);
}

const nested = "ml-1.5 border-l border-border pl-1 sm:ml-3 sm:pl-4";

function Rows({
	rows,
	editable,
	tree,
}: {
	rows: TreeRow[];
	editable: boolean;
	tree: Tree;
}) {
	return (
		<ul className="divide-y divide-border">
			{rows.map((row, index) =>
				row.level === null ? (
					// A Gruplama Satırı has no identity besides its position, and
					// nothing to edit.
					// biome-ignore lint/suspicious/noArrayIndexKey: see above.
					<li key={`grouping-${index}`} className="py-1">
						<span className="block py-1.5 pl-9 font-semibold">{row.name}</span>
						<div className={nested}>
							<Rows rows={row.children} editable={editable} tree={tree} />
						</div>
					</li>
				) : (
					<ItemRow key={keyOf(row)} row={row} editable={editable} tree={tree} />
				),
			)}
		</ul>
	);
}

function ItemRow({
	row,
	editable,
	tree,
}: {
	row: TreeRow;
	editable: boolean;
	tree: Tree;
}) {
	const key = keyOf(row);
	const open = !row.is_leaf && tree.open.has(key);
	const label = itemLabel(row);
	const action = editable ? t.edit : t.view;

	return (
		<li className="py-1">
			<div className="flex items-start gap-1">
				{row.is_leaf ? (
					<span className="size-8 shrink-0" />
				) : (
					<button
						type="button"
						className="flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-accent"
						aria-expanded={open}
						aria-controls={open ? `kalem-branch-${key}` : undefined}
						aria-label={`${t.under}: ${label}`}
						onClick={() => tree.toggle(key)}
					>
						<ChevronRight
							aria-hidden="true"
							className={cn(
								"size-4 text-muted-foreground transition-transform motion-reduce:transition-none",
								open && "rotate-90",
							)}
						/>
					</button>
				)}
				<Link
					to="/yonetim/kalemler/$yil/$kalem"
					params={{ yil: String(tree.year), kalem: key }}
					search={tree.search}
					title={`${action}: ${label}`}
					className="flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-0.5 rounded-md px-1 py-1.5 hover:bg-accent"
				>
					<span className="min-w-[8.5rem] font-mono font-bold">{label}</span>{" "}
					<span className="min-w-0 flex-1 basis-48">{itemName(row)}</span>
				</Link>
			</div>
			{open && (
				<div id={`kalem-branch-${key}`} className={nested}>
					<Branch branch={key} tree={tree} />
				</div>
			)}
		</li>
	);
}
