/**
 * The item fields a Bölüm's or Kod's page shows besides its name. One that is
 * not filled in (null, or absent on a level that never has it) is left out.
 */
import { Sheet } from "#/components/box";
import { Markdown, type Self } from "#/components/markdown/markdown";
import type { Atiflar } from "#/lib/atif-query";
import { messages } from "#/lib/messages";
import { formatPercent } from "#/lib/rates";

/** The Açıklama, always open: a Fasıl's long notes too. */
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

	return (
		<Sheet id="description-heading" label={messages.tariff.item.description}>
			<Markdown
				source={source}
				atiflar={atiflar}
				self={self}
				underSheet
				className="break-words [&_h5]:font-semibold [&_h6]:font-semibold [&>:first-child]:mt-0 [&>:last-child]:mb-0"
			/>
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
