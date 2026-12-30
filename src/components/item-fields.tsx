/**
 * The item fields a Bölüm's or Kod's page shows besides its name. One that is
 * not filled in (null, or absent on a level that never has it) is left out.
 */
import { Sheet } from "#/components/box";
import { Markdown, type Self } from "#/components/markdown/markdown";
import type { Atiflar } from "#/lib/atif-query";
import { messages } from "#/lib/messages";
import { formatPercent } from "#/lib/rates";

/** About a phone screen of text: a longer Açıklama starts closed. */
export const LONG_DESCRIPTION = 600;

/**
 * The Açıklama. A long one, such as a Fasıl's notes, is closed so that the
 * sub-items stay within reach; its text is in the HTML either way.
 */
export function ItemDescription({
	source,
	atiflar,
	self,
}: {
	source?: string | null;
	atiflar?: Atiflar;
	self?: Self;
}) {
	if (!source) return null;
	const text = (
		<Markdown
			source={source}
			atiflar={atiflar}
			self={self}
			underSheet
			className="break-words [&_h5]:font-semibold [&_h6]:font-semibold [&>:first-child]:mt-0 [&>:last-child]:mb-0"
		/>
	);

	return (
		<Sheet id="description-heading" label={messages.tariff.item.description}>
			{source.length <= LONG_DESCRIPTION ? (
				text
			) : (
				<details className="group">
					<summary className="cursor-pointer py-2 font-semibold underline decoration-input underline-offset-4">
						<span className="group-open:hidden">
							{messages.tariff.item.showDescription}
						</span>
						<span className="hidden group-open:inline">
							{messages.tariff.item.hideDescription}
						</span>
					</summary>
					<div className="mt-3">{text}</div>
				</details>
			)}
		</Sheet>
	);
}

/** A GTİP's Ölçü Birimi and Kanuni Vergi Haddi. "0" and "Birim yok" are values. */
export function ItemFacts({
	unit,
	legalLimit,
}: {
	unit?: string | null;
	legalLimit?: string | null;
}) {
	const hasUnit = unit != null;
	const hasLimit = legalLimit != null;
	if (!hasUnit && !hasLimit) return null;

	return (
		<Sheet id="facts-heading" label={messages.tariff.item.facts}>
			<dl className="space-y-3">
				{hasUnit && (
					<div>
						<dt className="text-sm text-muted-foreground">
							{messages.tariff.item.unit}
						</dt>
						<dd className="font-semibold">{unit}</dd>
					</div>
				)}
				{hasLimit && (
					<div>
						<dt className="text-sm text-muted-foreground">
							{messages.tariff.item.legalLimit}
						</dt>
						<dd>
							<span className="font-mono font-bold tab-nums">
								{formatPercent(legalLimit)}
							</span>
							<span className="block text-sm text-pretty text-muted-foreground">
								{messages.tariff.item.legalLimitNote}
							</span>
						</dd>
					</div>
				)}
			</dl>
		</Sheet>
	);
}
