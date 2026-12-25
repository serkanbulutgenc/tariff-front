import { Link } from "@tanstack/react-router";
import {
	Calculator,
	CornerDownRight,
	FileText,
	Percent,
	Scale,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Comb, pageClass, Sheet } from "#/components/box";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { messages } from "#/lib/messages";
import { type Child, type Crumb, formatCode } from "#/lib/tariff";
import { cn } from "#/lib/utils";

export type TariffTab = "detail" | "rates" | "calculation" | "btb";

/** The BTB tab: its label (with the count) and its content. */
export type BtbTab = { label: string; content: ReactNode };

/** The layout shared by the tariff pages: breadcrumb, header band, child list. */
export function TariffPage({
	edition,
	crumbs,
	code,
	name,
	actions,
	definition,
	facts,
	description,
	listLabel,
	children,
	after,
	noList = false,
	rates,
	calculator,
	btb,
	initialTab = "detail",
}: {
	edition: number;
	/** Omitted on the home page, which has nothing above it. */
	crumbs?: Crumb[];
	/** The page's own GTİP or fasıl code, shown in comb cells. */
	code?: string;
	name: ReactNode;
	/** What can be done with the node, under its name. */
	actions?: ReactNode;
	definition?: string;
	/** A GTİP's Ölçü Birimi and Kanuni Vergi Haddi. */
	facts?: ReactNode;
	/** The Açıklama, before the sub-items or the tabs. */
	description?: ReactNode;
	listLabel: string;
	children: ReactNode;
	/** Content below the child list, outside its navigation landmark. */
	after?: ReactNode;
	/** A leaf GTİP has no sub-items: no empty sheet. */
	noList?: boolean;
	/** A GTİP's rates and its calculator; with them the page is tabbed. */
	rates?: ReactNode;
	calculator?: ReactNode;
	/** A fourth tab, after the calculation; only a GTİP's page can have it. */
	btb?: BtbTab;
	initialTab?: TariffTab;
}) {
	const tabbed = rates !== undefined && calculator !== undefined;
	const list = noList ? null : (
		<Sheet id="children-heading" label={listLabel} bodyClassName="p-0 sm:p-0">
			<nav aria-labelledby="children-heading" className="p-4 sm:p-5">
				{children}
			</nav>
		</Sheet>
	);

	return (
		<main className={pageClass}>
			{crumbs && <Breadcrumb crumbs={crumbs} />}
			<div className="min-w-0 space-y-6">
				{/* The header band: the title, then its code in comb cells. */}
				<header className="rounded-lg border border-border bg-copy-blue p-4 sm:p-5">
					<h1 className="text-2xl font-extrabold text-pretty sm:text-3xl">
						{name}
					</h1>
					{/* Under the title, edge to edge: what it is, and what can be done with it. */}
					<div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
						<div className="flex flex-wrap items-center gap-x-4 gap-y-2">
							{code && (
								<Comb code={code} tone="ink" className="text-lg sm:text-xl" />
							)}
							<p className="text-sm text-muted-foreground">
								{messages.tariff.edition}: {edition}
							</p>
						</div>
						{actions}
					</div>
					{!tabbed && definition && (
						<p className="mt-3 text-pretty">
							<span className="font-semibold">
								{messages.tariff.fullDefinition}:
							</span>{" "}
							{definition}
						</p>
					)}
				</header>
				{/* The description leads the tabbed panel, whichever tab is open. */}
				{tabbed && definition && (
					<Sheet id="definition-heading" label={messages.tariff.fullDefinition}>
						<p className="text-pretty">{definition}</p>
					</Sheet>
				)}
				{facts}
				{description}
				{tabbed ? (
					<TariffTabs
						initial={initialTab}
						detail={list}
						rates={rates}
						calculator={calculator}
						btb={btb}
					/>
				) : (
					list
				)}
				{after}
			</div>
		</main>
	);
}

// One tab per job, in its copy: blue reads, green calculates.
// On a phone four tabs share 360 px: a label may wrap, and never overflows.
const tabClass =
	"h-10 min-w-0 flex-1 gap-2 rounded-md border border-input px-2 text-sm font-semibold data-[state=active]:border-primary data-[state=active]:shadow-none max-sm:h-auto max-sm:min-h-10 max-sm:px-1 max-sm:text-center max-sm:leading-tight max-sm:whitespace-normal max-sm:[&_svg]:hidden sm:px-4";

const copyTab = {
	blue: "bg-copy-blue/40 hover:bg-copy-blue/70 data-[state=active]:bg-copy-blue",
	green:
		"bg-copy-green/40 hover:bg-copy-green/70 data-[state=active]:bg-copy-green",
};

/** Detail, rates and the tax calculation, one at a time. Every panel is in the HTML. */
function TariffTabs({
	initial,
	detail,
	rates,
	calculator,
	btb,
}: {
	initial: TariffTab;
	/** The sub-items; a leaf GTİP has none, and then no tab. */
	detail: ReactNode;
	rates: ReactNode;
	calculator: ReactNode;
	btb?: BtbTab;
}) {
	const [tab, setTab] = useState<TariffTab>(
		initial === "detail" && !detail ? "rates" : initial,
	);
	const hasBtb = btb !== undefined;
	// A link to #hesap opens the calculation, one to #btb the BTBs.
	useEffect(() => {
		if (window.location.hash === "#hesap") setTab("calculation");
		if (window.location.hash === "#btb" && hasBtb) setTab("btb");
	}, [hasBtb]);

	return (
		<Tabs value={tab} onValueChange={(value) => setTab(value as TariffTab)}>
			<TabsList
				aria-label={messages.tariff.tabs.label}
				className="w-full flex-nowrap gap-2 bg-transparent p-0"
			>
				{detail && (
					<TabsTrigger value="detail" className={cn(tabClass, copyTab.blue)}>
						<FileText aria-hidden="true" />
						{messages.tariff.tabs.detail}
					</TabsTrigger>
				)}
				<TabsTrigger value="rates" className={cn(tabClass, copyTab.blue)}>
					<Percent aria-hidden="true" />
					{messages.tariff.tabs.rates}
				</TabsTrigger>
				<TabsTrigger
					value="calculation"
					className={cn(tabClass, copyTab.green)}
				>
					<Calculator aria-hidden="true" />
					{messages.tariff.tabs.calculation}
				</TabsTrigger>
				{btb && (
					<TabsTrigger value="btb" className={cn(tabClass, copyTab.blue)}>
						<Scale aria-hidden="true" />
						{btb.label}
					</TabsTrigger>
				)}
			</TabsList>
			{(
				[
					["detail", detail],
					["rates", rates],
					["calculation", calculator],
					["btb", btb?.content],
				] as const
			).map(([value, content]) =>
				content ? (
					<TabsContent
						key={value}
						value={value}
						forceMount
						className="mt-4 space-y-6 data-[state=inactive]:hidden"
					>
						{content}
					</TabsContent>
				) : null,
			)}
		</Tabs>
	);
}

/** The path to this page, one level per line, each stepped in from the one above. */
function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
	const link = "underline decoration-input underline-offset-4";
	return (
		<nav className="mb-5 text-sm" aria-label={messages.tariff.breadcrumb}>
			<ol className="space-y-1">
				<li>
					<Link to="/" className={link}>
						{messages.tariff.home}
					</Link>
				</li>
				{crumbs.map((crumb, index) => (
					<li
						key={crumb.kind === "section" ? "section" : crumb.code}
						className="flex items-baseline gap-1.5"
						// One step per level, narrower on a phone.
						style={{
							paddingInlineStart: `calc(${index + 1} * var(--crumb-step))`,
						}}
					>
						<CornerDownRight
							aria-hidden="true"
							className="size-3.5 shrink-0 translate-y-0.5 text-muted-foreground"
						/>
						{crumb.kind === "section" ? (
							<Link
								to="/bolum/$no"
								params={{ no: String(crumb.no) }}
								className={link}
							>
								{messages.tariff.section} {crumb.no}: {crumb.name}
							</Link>
						) : (
							<Link
								to="/tarife/$kod"
								params={{ kod: crumb.code }}
								className={link}
							>
								{formatCode(crumb.code)} {crumb.name}
							</Link>
						)}
					</li>
				))}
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
