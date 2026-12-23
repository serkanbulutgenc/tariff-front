/**
 * PROTOTYPE, THROWAWAY (tariff-infra#132). Not for main.
 *
 * Question: what does the Bağlayıcı Tarife Bilgisi (BTB) section on a GTİP's
 * detail page look like? Three structurally different answers, switched with
 * ?variant=A|B|C, on the real /tarife/$kod route. Data is mock; ?n= sets how many
 * BTBs the code has (0, 1, 3, 12) to stress the layouts.
 *
 *   A  A list of entries in one sheet under the tabs, first three shown.
 *   B  A dense table under the tabs, one row per BTB, a row opens its text.
 *   C  A fourth tab, "BTB (n)", with an accordion of entries.
 */
import { ChevronLeft, ChevronRight, ExternalLink, Scale } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Sheet } from "#/components/box";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "#/components/ui/accordion";
import { cn } from "#/lib/utils";

export type Btb = {
	no: string;
	start: string; // DD/MM/YYYY, as GTB shows it
	description: string;
	rationale: string;
};

const SEARCH_URL = "https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama";
const HEADING = "Bağlayıcı Tarife Bilgileri";
const NOTE =
	"Bağlayıcı tarife bilgisi, verildiği başvuru sahibini ve gümrük idaresini bağlar. Başka bir eşya için yol gösterici olarak okuyun.";

const POOL: Btb[] = [
	{
		no: "TR350000260084",
		start: "21/12/2026",
		description:
			"EYLYS Eye Care Kit-Model ECKW. 1 adet usb kablodan, göze takılan ısıtıcı maskeden, masaj rulosundan oluşmaktadır. Isıtıcı maskenin verdiği ısı ile dokuları hafifçe ısıtarak gözün dinlenmesini ve nemlenmesini sağlamakta olup masaj rulosu ise bu etkiyi artırmaya yardımcı olmaktadır.",
		rationale:
			"Türk Gümrük Tarife Cetveli İzahnamesi’nin 8516 tarife pozisyonu açıklama notları, Tarifenin Yorumuna İlişkin Genel Kurallar 1,3-b, 6",
	},
	{
		no: "TR060000260028",
		start: "22/12/2026",
		description: "ÖRNEK MARKA SPS-C605S MODEL güç adaptörü, 5 V çıkışlı.",
		rationale:
			"Tarifenin Yorumuna İlişkin Genel Kurallar 1 ve 6. 8504 pozisyonu açıklama notları.",
	},
	{
		no: "TR410000260024",
		start: "09/12/2026",
		description:
			"Plastik gövdeli, pille çalışan, elde taşınan, 3 aşamalı ışık ayarlı LED el feneri; şarj edilebilir lityum pil ve usb şarj kablosu ile birlikte sunulmaktadır.",
		rationale: "Genel Kural 1 ve 6, 8513 pozisyonu açıklama notları.",
	},
	...Array.from({ length: 9 }, (_, i) => ({
		no: `TR3400002601${String(10 + i).padStart(2, "0")}`,
		start: `${String(28 - i).padStart(2, "0")}/11/2026`,
		description: `ÖRNEK EŞYA ${i + 4}: ${"Uzun bir eşya tanımı, ölçüler ve bileşenler. ".repeat(1 + (i % 4))}`,
		rationale: `Genel Kural 1 ve 6, ${8500 + i} pozisyonu açıklama notları.`,
	})),
];

export function mockBtbs(n: number): Btb[] {
	return POOL.slice(0, n);
}

// ---- URL params without touching the route's own search parsing -------------

function useParam(key: string, fallback: string) {
	const [value, setValue] = useState(fallback);
	useEffect(() => {
		setValue(new URLSearchParams(window.location.search).get(key) ?? fallback);
	}, [key, fallback]);
	const set = (next: string) => {
		const url = new URL(window.location.href);
		url.searchParams.set(key, next);
		window.history.replaceState(null, "", url);
		setValue(next);
	};
	return [value, set] as const;
}

const VARIANTS = ["A", "B", "C"] as const;
const NAMES = { A: "List", B: "Table", C: "Tab" } as const;
const COUNTS = ["0", "1", "3", "12"] as const;
export type Variant = (typeof VARIANTS)[number];

export function useBtbPrototype() {
	const [raw, setVariant] = useParam("variant", "A");
	const [n, setN] = useParam("n", "3");
	const variant = (VARIANTS as readonly string[]).includes(raw)
		? (raw as Variant)
		: "A";
	return {
		variant,
		setVariant,
		n,
		setN,
		items: mockBtbs(Number(n) || 0),
	};
}

// ---- Shared bits ------------------------------------------------------------

function Note() {
	return (
		<p
			role="note"
			className="flex max-w-[70ch] gap-2 rounded-md border border-border bg-copy-pink p-3 text-sm"
		>
			<Scale aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
			{NOTE}
		</p>
	);
}

function Credit() {
	return (
		<p className="mt-4 text-sm text-muted-foreground">
			Kaynak: T.C. Ticaret Bakanlığı,{" "}
			<a
				href={SEARCH_URL}
				target="_blank"
				rel="noreferrer noopener"
				className="inline-flex items-center gap-1 underline decoration-input underline-offset-4 hover:decoration-current"
			>
				BTB sorgulama
				<ExternalLink aria-hidden="true" className="size-3" />
			</a>
			. Kaydı bulmak için BTB numarasını arama sayfasına yazın.
		</p>
	);
}

const mono = "font-mono font-bold tracking-wide tabular-nums";

// ---- Variant A: a list in one sheet -----------------------------------------

function VariantA({ items }: { items: Btb[] }) {
	const [all, setAll] = useState(false);
	const shown = all ? items : items.slice(0, 3);
	return (
		<Sheet
			id="btb-heading"
			label={HEADING}
			copy="blue"
			aside={<span className="text-xs font-semibold">{items.length}</span>}
		>
			<Note />
			<ol className="mt-4 divide-y divide-border">
				{shown.map((b) => (
					<li key={b.no} className="py-4 first:pt-0">
						<div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
							<span className={mono}>{b.no}</span>
							<span className="text-sm text-muted-foreground">
								Geçerlilik başlangıcı: {b.start}
							</span>
						</div>
						<p className="mt-2 max-w-[70ch] text-pretty">{b.description}</p>
						<p className="mt-2 max-w-[70ch] text-sm text-muted-foreground">
							<span className="font-semibold">Gerekçe:</span> {b.rationale}
						</p>
					</li>
				))}
			</ol>
			{items.length > 3 && (
				<button
					type="button"
					className="mt-2 text-sm font-semibold underline underline-offset-4"
					onClick={() => setAll((v) => !v)}
				>
					{all ? "İlk üçünü göster" : `Tümünü göster (${items.length})`}
				</button>
			)}
			<Credit />
		</Sheet>
	);
}

// ---- Variant B: a dense table, rows open ------------------------------------

function VariantB({ items }: { items: Btb[] }) {
	const [open, setOpen] = useState<string | null>(null);
	return (
		<Sheet
			id="btb-heading"
			label={HEADING}
			copy="blue"
			aside={<span className="text-xs font-semibold">{items.length}</span>}
		>
			<Note />
			<div className="mt-4 overflow-x-auto">
				<table className="w-full text-left" aria-labelledby="btb-heading">
					<thead className="table-head">
						<tr className="border-b border-input">
							<th scope="col" className="py-2 pr-4 whitespace-nowrap">
								BTB No
							</th>
							<th scope="col" className="py-2 pr-4 whitespace-nowrap">
								Başlangıç
							</th>
							<th scope="col" className="py-2">
								Eşyanın tanımı
							</th>
						</tr>
					</thead>
					<tbody>
						{items.map((b) => {
							const isOpen = open === b.no;
							return (
								<tr
									key={b.no}
									className="border-b border-border align-top"
									aria-expanded={isOpen}
								>
									<th scope="row" className={cn(mono, "py-2 pr-4 text-left")}>
										{b.no}
									</th>
									<td className="py-2 pr-4 whitespace-nowrap">{b.start}</td>
									<td className="py-2">
										<button
											type="button"
											onClick={() => setOpen(isOpen ? null : b.no)}
											className="block w-full text-left"
											aria-expanded={isOpen}
										>
											<span
												className={cn(
													"block max-w-[60ch]",
													!isOpen && "line-clamp-1",
												)}
											>
												{b.description}
											</span>
										</button>
										{isOpen && (
											<p className="mt-2 max-w-[60ch] text-sm text-muted-foreground">
												<span className="font-semibold">Gerekçe:</span>{" "}
												{b.rationale}
											</p>
										)}
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
			<Credit />
		</Sheet>
	);
}

// ---- Variant C: a fourth tab with an accordion ------------------------------

export function VariantCPanel({ items }: { items: Btb[] }) {
	return (
		<Sheet id="btb-heading" label={HEADING} copy="blue">
			<Note />
			<Accordion type="multiple" className="mt-4">
				{items.map((b) => (
					<AccordionItem key={b.no} value={b.no}>
						<AccordionTrigger className="items-start gap-3 text-left">
							<span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:gap-4">
								<span className={cn(mono, "shrink-0")}>{b.no}</span>
								<span className="truncate font-normal text-muted-foreground">
									{b.description}
								</span>
							</span>
							<span className="shrink-0 text-sm font-normal">{b.start}</span>
						</AccordionTrigger>
						<AccordionContent>
							<p className="max-w-[70ch] text-pretty">{b.description}</p>
							<p className="mt-2 max-w-[70ch] text-sm text-muted-foreground">
								<span className="font-semibold">Gerekçe:</span> {b.rationale}
							</p>
						</AccordionContent>
					</AccordionItem>
				))}
			</Accordion>
			<Credit />
		</Sheet>
	);
}

/** What goes under the tabs: A and B. C is a tab, so it renders nothing here. */
export function BtbBelowTabs({
	variant,
	items,
}: {
	variant: Variant;
	items: Btb[];
}): ReactNode {
	if (items.length === 0) return null; // A code without a BTB shows nothing.
	if (variant === "A") return <VariantA items={items} />;
	if (variant === "B") return <VariantB items={items} />;
	return null;
}

// ---- The switcher -----------------------------------------------------------

export function PrototypeSwitcher({
	variant,
	setVariant,
	n,
	setN,
}: {
	variant: Variant;
	setVariant: (v: string) => void;
	n: string;
	setN: (n: string) => void;
}) {
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			const el = document.activeElement as HTMLElement | null;
			if (el?.matches("input, textarea, select, [contenteditable]")) return;
			const i = VARIANTS.indexOf(variant);
			if (e.key === "ArrowLeft")
				setVariant(VARIANTS[(i + VARIANTS.length - 1) % VARIANTS.length]);
			if (e.key === "ArrowRight")
				setVariant(VARIANTS[(i + 1) % VARIANTS.length]);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});
	if (import.meta.env.PROD) return null;
	const step = (d: number) =>
		setVariant(
			VARIANTS[
				(VARIANTS.indexOf(variant) + d + VARIANTS.length) % VARIANTS.length
			],
		);
	const btn =
		"grid size-8 place-items-center rounded-full hover:bg-white/20 focus-visible:outline-2";
	return (
		<div
			className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-black px-3 py-2 text-sm text-white shadow-lg"
			role="toolbar"
			aria-label="Prototype"
		>
			<button type="button" className={btn} onClick={() => step(-1)}>
				<ChevronLeft aria-label="Previous variant" className="size-4" />
			</button>
			<span className="min-w-28 text-center font-semibold">
				{variant} ({NAMES[variant]})
			</span>
			<button type="button" className={btn} onClick={() => step(1)}>
				<ChevronRight aria-label="Next variant" className="size-4" />
			</button>
			<span className="h-5 w-px bg-white/30" />
			<span className="flex items-center gap-1" aria-label="Number of BTBs">
				{COUNTS.map((c) => (
					<button
						key={c}
						type="button"
						onClick={() => setN(c)}
						className={cn(
							"rounded-full px-2 py-0.5",
							n === c ? "bg-white text-black" : "hover:bg-white/20",
						)}
					>
						{c}
					</button>
				))}
			</span>
			<span className="text-xs opacity-70">mock</span>
		</div>
	);
}
