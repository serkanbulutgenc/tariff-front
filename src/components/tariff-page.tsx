import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Comb, pageClass, Sheet } from "#/components/box";
import { messages } from "#/lib/messages";
import { type Child, type Crumb, formatCode } from "#/lib/tariff";

/** The layout shared by the tariff pages: breadcrumb, name, child list. */
export function TariffPage({
	edition,
	crumbs,
	code,
	name,
	definition,
	listLabel,
	children,
	after,
	aside,
}: {
	edition: number;
	/** Omitted on the home page, which has nothing above it. */
	crumbs?: Crumb[];
	/** The page's own GTİP or fasıl code, shown in comb cells. */
	code?: string;
	name: ReactNode;
	definition?: string;
	listLabel: string;
	children: ReactNode;
	/** Content below the child list, outside its navigation landmark. */
	after?: ReactNode;
	/** The save panel: beside the head on wide screens. */
	aside?: ReactNode;
}) {
	return (
		<main className={pageClass}>
			{crumbs && <Breadcrumb crumbs={crumbs} />}
			<div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
				<div className="min-w-0 space-y-6">
					<header>
						{code && <Comb code={code} className="text-lg sm:text-xl" />}
						<h1 className="mt-2 max-w-[40ch] text-2xl font-extrabold sm:text-3xl">
							{name}
						</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							{messages.tariff.edition}: {edition}
						</p>
						{definition && (
							<p className="mt-3 max-w-[70ch]">
								<span className="font-semibold">
									{messages.tariff.fullDefinition}:
								</span>{" "}
								{definition}
							</p>
						)}
					</header>
					<Sheet
						id="children-heading"
						label={listLabel}
						bodyClassName="p-0 sm:p-0"
					>
						<nav aria-labelledby="children-heading" className="p-4 sm:p-5">
							{children}
						</nav>
					</Sheet>
					{after}
				</div>
				{aside && <div className="space-y-6">{aside}</div>}
			</div>
		</main>
	);
}

function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
	return (
		<nav className="mb-5 text-sm" aria-label={messages.tariff.breadcrumb}>
			<ol className="flex flex-wrap items-center gap-x-2 gap-y-1 [&>li+li]:before:mr-2 [&>li+li]:before:content-['›']">
				<li>
					<Link to="/" className="underline">
						{messages.tariff.home}
					</Link>
				</li>
				{crumbs.map((crumb) =>
					crumb.kind === "section" ? (
						<li key="section">
							<Link
								to="/bolum/$no"
								params={{ no: String(crumb.no) }}
								className="underline"
							>
								{messages.tariff.section} {crumb.no}: {crumb.name}
							</Link>
						</li>
					) : (
						<li key={crumb.code}>
							<Link
								to="/tarife/$kod"
								params={{ kod: crumb.code }}
								className="underline"
							>
								{formatCode(crumb.code)} {crumb.name}
							</Link>
						</li>
					),
				)}
			</ol>
		</nav>
	);
}

/** Coded rows link to their page; grouping rows show their rows indented. */
export function ChildList({ rows }: { rows: Child[] }) {
	if (rows.length === 0) return null;

	return (
		<ul className="divide-y divide-border">
			{rows.map((row, index) => (
				// Grouping rows have no identity besides their position.
				<li key={row.code ?? `grouping-${index}`} className="py-1.5">
					{row.kind === "node" && row.code !== null ? (
						<Link
							to="/tarife/$kod"
							params={{ kod: row.code }}
							className="-mx-2 flex flex-wrap gap-x-4 rounded-md px-2 py-1 hover:bg-accent"
						>
							<span className="min-w-[8.5rem] font-mono font-bold underline decoration-input underline-offset-4">
								{formatCode(row.code)}
							</span>
							<span className="min-w-0 flex-1">{row.name}</span>
						</Link>
					) : (
						<>
							<span className="font-semibold">{row.name}</span>
							{row.children.length > 0 && (
								<div className="mt-1 border-l border-border pl-4 sm:pl-6">
									<ChildList rows={row.children} />
								</div>
							)}
						</>
					)}
				</li>
			))}
		</ul>
	);
}
