/**
 * What the sanitizer lets through. GitHub's schema, narrowed: no `rehype-raw`
 * feeds it, so raw HTML never gets here, but this is the second wall, and what
 * the Yazı blocks need is added by name and attribute only.
 */
import { defaultSchema, type Options } from "rehype-sanitize";
import { blockAttributes } from "./markdown-directives";

export const sanitizeSchema: Options = {
	...defaultSchema,
	tagNames: [
		...(defaultSchema.tagNames ?? []),
		"md-atif",
		...Object.keys(blockAttributes),
	],
	attributes: {
		...defaultSchema.attributes,
		"md-atif": ["kind", "value"],
		...Object.fromEntries(
			Object.entries(blockAttributes).map(([tag, names]) => [tag, [...names]]),
		),
	},
	// No `tel:`, `data:`, `javascript:` or anything else that runs or dials.
	protocols: {
		...defaultSchema.protocols,
		href: ["http", "https", "mailto"],
		src: ["http", "https"],
	},
};
