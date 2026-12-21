/**
 * Draws a Yazı's Markdown. The editor's preview and the public page use this
 * one component, so what is previewed is what is published. It holds no state
 * and loads nothing, so it renders on the server too.
 */
import { Info, TriangleAlert } from "lucide-react";
import {
	Children,
	type ComponentProps,
	isValidElement,
	type ReactElement,
	type ReactNode,
} from "react";
import ReactMarkdown, { type Components, type Options } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";

import remarkGfm from "remark-gfm";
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
import { remarkBlocks, remarkContainers } from "#/lib/markdown-directives";
import { sanitizeSchema } from "#/lib/markdown-schema";
import { messages } from "#/lib/messages";
import { cn } from "#/lib/utils";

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
				<AccordionContent forceMount className="data-[state=closed]:hidden">
					{children}
				</AccordionContent>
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

function isExternal(href: string | undefined) {
	return href !== undefined && /^https?:\/\//i.test(href);
}

const components = {
	"md-tabs": MdTabs,
	"md-tab": MdTab,
	"md-accordion": MdAccordion,
	"md-callout": MdCallout,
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
	a: ({ node: _, href, className, ...props }) => (
		<a
			href={href}
			className={cn("underline underline-offset-2", className)}
			{...(isExternal(href) && { rel: "noopener noreferrer nofollow" })}
			{...props}
		/>
	),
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
	remarkPlugins: [remarkGfm, remarkContainers, remarkBlocks],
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

export function Markdown({
	source,
	className,
}: {
	source: string;
	className?: string;
}) {
	return (
		<div className={className}>
			<ReactMarkdown {...options}>{source}</ReactMarkdown>
		</div>
	);
}
