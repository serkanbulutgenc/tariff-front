/**
 * The remark plugins behind the Yazı blocks. `remark-directive` reads every
 * `:name` as a directive, so `10:30`, `10:30[^1]` and `oranı:yuzde` would lose
 * text. Here only the container form (`:::name`) is parsed, and of those only
 * the blocks the site knows; any other is written back as the author typed it.
 *
 *   ::::tabs                     :::accordion{title="Başlık"}
 *   :::tab{title="A"}            :::info
 *   :::                          :::warning
 *   ::::                         :::kod{code="010121000000"}
 *                                :::
 */
import type { Nodes, Parent, Root, RootContent } from "mdast";
import {
	type ContainerDirective,
	directiveFromMarkdown,
} from "mdast-util-directive";
import { directive } from "micromark-extension-directive";
import type { Processor } from "unified";
import { CONTINUE, visit } from "unist-util-visit";

/** The hast element each block becomes; `components` maps them to shadcn. */
export const blockTags = {
	tabs: "md-tabs",
	tab: "md-tab",
	accordion: "md-accordion",
	info: "md-callout",
	warning: "md-callout",
	kod: "md-kod",
} as const;

/** The only attributes a block keeps, and on which hast element. */
export const blockAttributes = {
	"md-tabs": [],
	"md-tab": ["title"],
	"md-accordion": ["title"],
	"md-callout": ["kind", "title"],
	"md-kod": ["code"],
} as const;

export const MAX_TITLE = 120;

/** A Kod as the tariff writes it: digits only. */
const KOD = /^\d{1,12}$/;

/** The Kods that the Kod cards of a text name, in order, once each. */
export function kodCardCodes(source: string): string[] {
	const found = source.matchAll(/^[ \t]*:::kod\{[^}\n]*\bcode="(\d{1,12})"/gm);
	return [...new Set([...found].map((match) => match[1] as string))];
}

const isBlock = (name: string): name is keyof typeof blockTags =>
	Object.hasOwn(blockTags, name);

/**
 * `remark-directive`'s syntax without the text (`:name`) and leaf (`::name`)
 * forms. The container is the first of the two flow constructs.
 */
function containersOnly() {
	const flow = directive().flow?.[58];
	const container = Array.isArray(flow) ? flow[0] : flow;
	return { flow: { 58: container } };
}

/** Use in place of `remark-directive`. */
export function remarkContainers(this: Processor) {
	const data = this.data() as Record<string, unknown[] | undefined>;
	data.micromarkExtensions = [
		...(data.micromarkExtensions ?? []),
		containersOnly(),
	];
	data.fromMarkdownExtensions = [
		...(data.fromMarkdownExtensions ?? []),
		directiveFromMarkdown(),
	];
}

const isTab = (node: Nodes): node is ContainerDirective =>
	node.type === "containerDirective" && node.name === "tab";

/** Tabs hold nothing but tabs, and at least one: else nothing would be shown. */
function tabsAreValid(node: ContainerDirective): boolean {
	return node.children.length > 0 && node.children.every(isTab);
}

function isKnown(node: ContainerDirective, parent: Parent): boolean {
	if (!isBlock(node.name)) return false;
	if (node.name === "tabs") return tabsAreValid(node);
	if (node.name === "kod") return KOD.test(node.attributes?.code ?? "");
	if (node.name === "tab") {
		return (
			parent.type === "containerDirective" &&
			(parent as ContainerDirective).name === "tabs" &&
			tabsAreValid(parent as ContainerDirective)
		);
	}
	return true;
}

function title(node: ContainerDirective): string | undefined {
	const value = node.attributes?.title?.trim();
	return value ? value.slice(0, MAX_TITLE) : undefined;
}

function paragraph(value: string): RootContent {
	return { type: "paragraph", children: [{ type: "text", value }] };
}

export function remarkBlocks() {
	return (tree: Root, file: { toString(): string }) => {
		const source = String(file);

		visit(tree, "containerDirective", (node, index, parent) => {
			if (index === undefined || !parent) return;

			if (isKnown(node, parent)) {
				const tag = blockTags[node.name as keyof typeof blockTags];
				const properties: Record<string, string> = {};
				const label = title(node);
				if (tag === "md-callout") properties.kind = node.name;
				if (tag === "md-kod") properties.code = node.attributes?.code ?? "";
				if (label) properties.title = label;
				node.data = { ...node.data, hName: tag, hProperties: properties };
				return CONTINUE;
			}

			// Not ours: its two fence lines come back as text around the content.
			const start = node.position?.start.offset;
			const end = node.position?.end.offset;
			if (start === undefined || end === undefined) return;
			const lines = source.slice(start, end).split("\n");
			const open = lines[0] ?? "";
			const close = lines.length > 1 ? (lines[lines.length - 1] ?? "") : "";
			parent.children.splice(
				index,
				1,
				paragraph(open),
				...(node.children as RootContent[]),
				...(close ? [paragraph(close)] : []),
			);
			return [CONTINUE, index];
		});
	};
}
