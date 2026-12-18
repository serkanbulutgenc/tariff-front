import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { messages } from "#/lib/messages";
import { type Child, type Crumb, formatCode } from "#/lib/tariff";

/** The layout shared by the tariff pages: breadcrumb, name, child list. */
export function TariffPage({
	edition,
	crumbs,
	name,
	actions,
	definition,
	listLabel,
	children,
	after,
}: {
	edition: number;
	/** Omitted on the home page, which has nothing above it. */
	crumbs?: Crumb[];
	name: ReactNode;
	/** What can be done with the node, under its name. */
	actions?: ReactNode;
	definition?: string;
	listLabel: string;
	children: ReactNode;
	/** Content below the child list, outside its navigation landmark. */
	after?: ReactNode;
}) {
	return (
		<main className="mx-auto max-w-3xl px-4 py-6 sm:p-8">
			{crumbs && <Breadcrumb crumbs={crumbs} />}
			<p className="text-sm text-muted-foreground">
				{messages.tariff.edition}: {edition}
			</p>
			<h1 className="mt-1 text-2xl font-bold">{name}</h1>
			{actions}
			{definition && (
				<p className="mt-4">
					<span className="font-semibold">
						{messages.tariff.fullDefinition}:
					</span>{" "}
					{definition}
				</p>
			)}
			<nav className="mt-6" aria-label={listLabel}>
				{children}
			</nav>
			{after}
		</main>
	);
}

function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
	return (
		<nav className="mb-4 text-sm" aria-label={messages.tariff.breadcrumb}>
			<ol className="flex flex-col gap-1">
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
		<ul className="space-y-2">
			{rows.map((row, index) => (
				// Grouping rows have no identity besides their position.
				<li key={row.code ?? `grouping-${index}`}>
					{row.kind === "node" && row.code !== null ? (
						<Link
							to="/tarife/$kod"
							params={{ kod: row.code }}
							className="underline"
						>
							<span className="font-mono">{formatCode(row.code)}</span>{" "}
							{row.name}
						</Link>
					) : (
						<>
							<span className="font-semibold">{row.name}</span>
							{row.children.length > 0 && (
								<div className="mt-2 pl-4 sm:pl-6">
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
