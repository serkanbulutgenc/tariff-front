import type { ReactNode } from "react";

/**
 * A small, safe renderer for a Yazı's Markdown: headings, paragraphs, bullet
 * lists, bold, italic and http(s) links. Everything is built as React nodes,
 * so no text from the API ever becomes HTML.
 */
export function Markdown({ source }: { source: string }) {
	const blocks = source
		.replace(/\r\n/g, "\n")
		.trim()
		.split(/\n{2,}/);

	return (
		<div className="max-w-[65ch] space-y-4">
			{blocks.map((block, index) => (
				// Blocks have no identity besides their position.
				// biome-ignore lint/suspicious/noArrayIndexKey: positional blocks
				<Block key={index} text={block} />
			))}
		</div>
	);
}

function Block({ text }: { text: string }) {
	const heading = /^(#{1,4})\s+(.*)$/.exec(text);
	if (heading && !text.includes("\n")) {
		const level = heading[1].length;
		const className = "mt-2 font-bold text-xl";
		return level === 1 ? (
			<h2 className={className}>{inline(heading[2])}</h2>
		) : (
			<h3 className={className}>{inline(heading[2])}</h3>
		);
	}
	const lines = text.split("\n");
	if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
		return (
			<ul className="list-disc space-y-1 pl-5">
				{lines.map((line, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: positional items
					<li key={index}>{inline(line.replace(/^\s*[-*]\s+/, ""))}</li>
				))}
			</ul>
		);
	}
	return <p>{inline(lines.join(" "))}</p>;
}

const TOKEN = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)\s]+\))/g;

function inline(text: string): ReactNode[] {
	return text.split(TOKEN).map((part, index) => {
		const key = `${index}-${part}`;
		if (/^\*\*[^*]+\*\*$/.test(part))
			return <strong key={key}>{part.slice(2, -2)}</strong>;
		if (/^\*[^*]+\*$/.test(part)) return <em key={key}>{part.slice(1, -1)}</em>;
		const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
		if (link && /^https?:\/\//i.test(link[2])) {
			return (
				<a
					key={key}
					href={link[2]}
					rel="noopener noreferrer"
					className="underline"
				>
					{link[1]}
				</a>
			);
		}
		return part;
	});
}
