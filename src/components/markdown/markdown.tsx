/**
 * Draws a Yazı's Markdown. The editor's preview and the public page use this
 * one component, so what is previewed is what is published. It holds no state
 * and loads nothing, so it renders on the server too.
 */
import { Info, TriangleAlert } from "lucide-react";
import {
	Children,
	type ComponentProps,
	createContext,
	isValidElement,
	type ReactElement,
	type ReactNode,
	useContext,
} from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";

import remarkGfm from "remark-gfm";
import { AtifLink } from "#/components/markdown/atif-link";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "#/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "#/components/ui/alert";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs";
import { type MentionKind, remarkAtif, siteTarget } from "#/lib/atif";
import type { Atiflar } from "#/lib/atif-query";
import { remarkBlocks, remarkContainers } from "#/lib/markdown-directives";
import { sanitizeSchema } from "#/lib/markdown-schema";
import { messages } from "#/lib/messages";
import { formatCode, plainName } from "#/lib/tariff";
import { codeName } from "#/lib/titles";
import { cn } from "#/lib/utils";

/**
 * What a Kod card shows of its Kod, loaded by the page's loader: the Kod's name,
 * or null if the Geçerli Sürüm no longer has it. A Kod that is not among them
 * (the editor's preview loads nothing) shows only its number.
 */
export type KodCards = Record<string, { name: string } | null>;

const KodCardsContext = createContext<KodCards>({});

/** The item whose page a text is on: its mentions of itself are not linked. */
export type Self = { code?: string; section?: number };

const AtifContext = createContext<{ atiflar?: Atiflar; self?: Self }>({});

/** The link and card of a target, or null if the Geçerli Sürüm has none. */
function useTarget(kind: MentionKind | undefined, value: string | undefined) {
	const { atiflar, self } = useContext(AtifContext);
	if (!atiflar || !kind || !value) return null;
	if (kind === "section") {
		const name = atiflar.sections[value];
		if (name === undefined) return null;
		return {
			href: `/bolum/${value}`,
			own: self?.section === Number(value),
			card: { heading: `${messages.tariff.section} ${value}: ${name}` },
		};
	}
	const target = atiflar.codes[value];
	if (!target) return null;
	const name = plainName(codeName(target.code, target.name));
	return {
		href: `/tarife/${target.code}`,
		own: self?.code === target.code,
		card: {
			heading: `${formatCode(target.code)} ${name}`,
			// The first is the Fasıl, whose name is a title, unless it is the target.
			parents: target.parents
				.map((parent, i) =>
					plainName(
						i === 0 ? codeName(target.code.slice(0, 2), parent) : parent,
					),
				)
				.join(" › "),
		},
	};
}

function MdAtif({
	kind,
	value,
	children,
}: {
	kind?: MentionKind;
	value?: string;
	children?: ReactNode;
}) {
	const target = useTarget(kind, value);
	if (!target || target.own) return <>{children}</>;
	return (
		<AtifLink href={target.href} card={target.card} code={kind === "code"}>
			{children}
		</AtifLink>
	);
}

/** A link of the text; one to a Kod or a Bölüm gets the card too. */
function MdLink({ href, className, children, ...props }: ComponentProps<"a">) {
	const wanted = siteTarget(href);
	const target = useTarget(wanted?.kind, wanted?.value);
	if (target) {
		return (
			<AtifLink href={target.href} card={target.card}>
				{children}
			</AtifLink>
		);
	}
	return (
		<a
			href={href}
			className={cn("underline underline-offset-2", className)}
			{...(isExternal(href) && { rel: "noopener noreferrer nofollow" })}
			{...props}
		>
			{children}
		</a>
	);
}

type BlockProps = { title?: string; kind?: string; children?: ReactNode };

/** The tab elements among the children, as the title and content of each. */
function tabsOf(children: ReactNode) {
	return Children.toArray(children)
		.filter(
			(child) => isValidElement<BlockProps>(child) && child.type === MdTab,
		)
		.map((child, i) => {
			const { title, children } = (child as ReactElement<BlockProps>).props;
			return { id: `tab-${i}`, title, content: children };
		});
}

/** Only read by `MdTabs`; it is not drawn on its own. */
function MdTab({ children }: BlockProps) {
	return <>{children}</>;
}

/** Every tab's content is in the HTML; the inactive ones are `hidden`. */
function MdTabs({ children }: BlockProps) {
	const tabs = tabsOf(children);
	if (tabs.length === 0) return null;
	return (
		<Tabs defaultValue="tab-0" className="not-prose my-4">
			<TabsList>
				{tabs.map((tab, i) => (
					<TabsTrigger key={tab.id} value={tab.id}>
						{tab.title || `${i + 1}`}
					</TabsTrigger>
				))}
			</TabsList>
			{tabs.map((tab) => (
				<TabsContent
					key={tab.id}
					value={tab.id}
					forceMount
					className="data-[state=inactive]:hidden"
				>
					{tab.content}
				</TabsContent>
			))}
		</Tabs>
	);
}

/** The content stays in the HTML while closed. */
function MdAccordion({ title, children }: BlockProps) {
	return (
		<Accordion type="multiple" className="my-4 rounded-lg border px-4">
			<AccordionItem value="item">
				<AccordionTrigger>
					{title || messages.markdown.details}
				</AccordionTrigger>
				<AccordionContent forceMount>{children}</AccordionContent>
			</AccordionItem>
		</Accordion>
	);
}

function MdCallout({ kind, title, children }: BlockProps) {
	const warning = kind === "warning";
	const Icon = warning ? TriangleAlert : Info;
	const label = warning ? messages.markdown.warning : messages.markdown.info;
	return (
		<Alert variant={warning ? "warning" : "info"} className="my-4">
			<Icon aria-hidden="true" />
			<AlertTitle className={title ? undefined : "sr-only"}>
				{title || label}
			</AlertTitle>
			<AlertDescription>{children}</AlertDescription>
		</Alert>
	);
}

/** The card of a Kod. A Kod that has gone is faded, not removed. */
function MdKod({ code }: { code?: string }) {
	const cards = useContext(KodCardsContext);
	if (!code) return null;
	const card = cards[code];
	const gone = card === null;
	return (
		<div
			data-kod={code}
			data-gone={gone ? "" : undefined}
			className={cn(
				"my-4 rounded-lg border p-4",
				gone && "border-dashed bg-muted/40 text-muted-foreground",
			)}
		>
			<p className="text-sm text-muted-foreground">
				{messages.yazilar.kodCard}
			</p>
			<p className="mt-1 font-semibold">
				{gone ? (
					<span className="font-mono">{formatCode(code)}</span>
				) : (
					<a href={`/tarife/${code}`} className="underline underline-offset-2">
						<span className="font-mono">{formatCode(code)}</span>
						{card ? ` ${plainName(codeName(code, card.name))}` : null}
					</a>
				)}
			</p>
			{gone && <p className="mt-1 text-sm">{messages.yazilar.notInEdition}</p>}
		</div>
	);
}

function isExternal(href: string | undefined) {
	return href !== undefined && /^https?:\/\//i.test(href);
}

const components = {
	"md-tabs": MdTabs,
	"md-tab": MdTab,
	"md-accordion": MdAccordion,
	"md-callout": MdCallout,
	"md-kod": MdKod,
	h1: ({ node: _, className, ...props }) => (
		<h1 className={cn("mt-8 mb-3 text-3xl font-bold", className)} {...props} />
	),
	h2: ({ node: _, className, ...props }) => (
		<h2 className={cn("mt-8 mb-3 text-2xl font-bold", className)} {...props} />
	),
	h3: ({ node: _, className, ...props }) => (
		<h3
			className={cn("mt-6 mb-2 text-xl font-semibold", className)}
			{...props}
		/>
	),
	h4: ({ node: _, className, ...props }) => (
		<h4
			className={cn("mt-4 mb-2 text-lg font-semibold", className)}
			{...props}
		/>
	),
	p: ({ node: _, className, ...props }) => (
		<p className={cn("my-3 leading-7", className)} {...props} />
	),
	ul: ({ node: _, className, ...props }) => (
		<ul className={cn("my-3 list-disc pl-6", className)} {...props} />
	),
	ol: ({ node: _, className, ...props }) => (
		<ol className={cn("my-3 list-decimal pl-6", className)} {...props} />
	),
	blockquote: ({ node: _, className, ...props }) => (
		<blockquote
			className={cn("my-4 border-l-4 pl-4 text-muted-foreground", className)}
			{...props}
		/>
	),
	pre: ({ node: _, className, ...props }) => (
		<pre
			className={cn(
				"my-4 overflow-x-auto rounded-md bg-muted p-3 text-sm",
				className,
			)}
			{...props}
		/>
	),
	code: ({ node: _, className, ...props }) => (
		<code className={cn("font-mono text-[0.9em]", className)} {...props} />
	),
	"md-atif": MdAtif,
	a: ({ node: _, ...props }) => <MdLink {...props} />,
	img: ({ node: _, alt, ...props }) => (
		<img
			alt={alt ?? ""}
			loading="lazy"
			className="my-4 max-w-full rounded-md"
			{...props}
		/>
	),
	table: ({ node: _, ...props }) => (
		<Table {...(props as ComponentProps<typeof Table>)} />
	),
	thead: ({ node: _, ...props }) => <TableHeader {...props} />,
	tbody: ({ node: _, ...props }) => <TableBody {...props} />,
	tr: ({ node: _, ...props }) => <TableRow {...props} />,
	th: ({ node: _, ...props }) => <TableHead {...props} />,
	td: ({ node: _, ...props }) => <TableCell {...props} />,
	section: ({ node: _, className, ...props }) => (
		<section
			className={cn(
				className === "footnotes" && "mt-8 border-t pt-4 text-sm",
				className,
			)}
			{...props}
		/>
	),
} satisfies Components & Record<string, unknown>;

const options: Options = {
	remarkPlugins: [remarkGfm, remarkContainers, remarkBlocks, remarkAtif],
	// No `rehype-raw`: HTML in the text is never parsed, and the sanitizer is
	// still the last word.
	rehypePlugins: [[rehypeSanitize, sanitizeSchema]],
	remarkRehypeOptions: {
		footnoteLabel: messages.markdown.footnotes,
		footnoteBackLabel: (index: number) =>
			`${index + 1}. ${messages.markdown.backToReference}`,
	},
	components: components as Components,
};

type HastNode = { type: string; tagName?: string; children?: HastNode[] };

/** `#` becomes an h3: under a page's h1 and the h2 of the sheet around it. */
function demoteHeadings(node: HastNode) {
	const level = /^h([1-6])$/.exec(node.tagName ?? "")?.[1];
	if (level) node.tagName = `h${Math.min(Number(level) + 2, 6)}`;
	node.children?.forEach(demoteHeadings);
}

const rehypeUnderSheet = () => demoteHeadings;

const underSheetOptions: Options = {
	...options,
	rehypePlugins: [...(options.rehypePlugins ?? []), rehypeUnderSheet],
};

export function Markdown({
	source,
	className,
	kodCards = {},
	underSheet = false,
	atiflar,
	self,
}: {
	source: string;
	className?: string;
	kodCards?: KodCards;
	/** For a text inside a Sheet: its headings start below the Sheet's own. */
	underSheet?: boolean;
	/** Where the mentions lead (`useAtiflar`); without it they stay text. */
	atiflar?: Atiflar;
	self?: Self;
}) {
	return (
		<div className={className}>
			<KodCardsContext.Provider value={kodCards}>
				<AtifContext.Provider value={{ atiflar, self }}>
					<ReactMarkdown {...(underSheet ? underSheetOptions : options)}>
						{source}
					</ReactMarkdown>
				</AtifContext.Provider>
			</KodCardsContext.Provider>
		</div>
	);
}
