import { type ReactNode, useId } from "react";
import { type Copy, Sheet } from "#/components/box";
import { messages } from "#/lib/messages";
import type { FileKind } from "#/lib/tarife";

const dates = new Intl.DateTimeFormat("tr-TR", {
	dateStyle: "medium",
	timeStyle: "short",
});
export const date = (value: string | null | undefined) =>
	value ? dates.format(new Date(value)) : messages.tarife.none;

export const FILES: FileKind[] = [
	"tree",
	"rates",
	"groups",
	"items",
	"members",
];

export function Section({
	title,
	copy,
	children,
}: {
	title: string;
	copy?: Copy;
	children: ReactNode;
}) {
	const id = useId();
	return (
		<Sheet id={id} label={title} copy={copy} className="mt-6">
			{children}
		</Sheet>
	);
}
