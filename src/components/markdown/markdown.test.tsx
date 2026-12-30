import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { kodCardCodes } from "#/lib/markdown-directives";
import { type KodCards, Markdown } from "./markdown";

const render = (source: string) =>
	renderToStaticMarkup(<Markdown source={source} />);

describe("Markdown", () => {
	describe("unknown directives stay as typed", () => {
		it("keeps a time and a ratio", () => {
			const html = render("Saat 10:30 ve oranı:yuzde olarak.");
			expect(html).toContain("10:30");
			expect(html).toContain("oranı:yuzde");
		});

		it("still reads a footnote right after a time", () => {
			const html = render("Saat 10:30[^1]\n\n[^1]: Not");
			expect(html).toContain("10:30");
			expect(html).toContain("data-footnote-ref");
			expect(html).toContain("Not");
		});

		it("keeps emphasis inside an unknown directive's text", () => {
			expect(render("a :x[**kalın**] b")).toContain("<strong");
		});

		it("keeps an unknown text directive with its label and attributes", () => {
			const html = render(":abbr[KDV]{title=Vergi}");
			expect(html).toContain(":abbr[KDV]{title=Vergi}");
		});

		it("keeps an unknown container with its fences and content", () => {
			const html = render(":::bilinmeyen{a=1}\niç metin\n:::");
			expect(html).toContain(":::bilinmeyen{a=1}");
			expect(html).toContain("iç metin");
			expect(html).toContain(":::</p>");
		});

		it("does not take a known name written as text or leaf directive", () => {
			expect(render("a :info b")).toContain(":info");
			expect(render("::info")).toContain("::info");
		});
	});

	describe("tabs", () => {
		const source = [
			"::::tabs",
			':::tab{title="Birinci"}',
			"ilk içerik",
			":::",
			':::tab{title="İkinci"}',
			"gizli içerik",
			":::",
			"::::",
		].join("\n");

		it("renders a tablist with every tab's content in the HTML", () => {
			const html = render(source);
			expect(html).toContain('role="tablist"');
			expect(html).toContain("Birinci");
			expect(html).toContain("İkinci");
			expect(html).toContain("ilk içerik");
			expect(html).toContain("gizli içerik");
		});

		it("hides the inactive tab's content with CSS but keeps it in the HTML", () => {
			const html = render(source);
			const panels = html.match(/<div[^>]*role="tabpanel"[^>]*>/g) ?? [];
			expect(panels).toHaveLength(2);
			expect(panels[0]).toContain('data-state="active"');
			expect(panels[1]).toContain('data-state="inactive"');
			expect(panels[1]).toContain("data-[state=inactive]:hidden");
		});

		it("writes a tab outside tabs as it was typed", () => {
			const html = render(':::tab{title="A"}\nx\n:::');
			expect(html).not.toContain('role="tab');
			expect(html).toContain(":::tab{title=");
		});

		it("writes tabs with anything but tabs inside as typed", () => {
			const html = render("::::tabs\nmetin\n::::");
			expect(html).not.toContain('role="tablist"');
			expect(html).toContain("metin");
			expect(html).toContain("::::tabs");
		});
	});

	describe("accordion", () => {
		const html = render(':::accordion{title="Soru"}\ncevap\n:::');

		it("renders a button with the title and keeps the answer in the HTML", () => {
			expect(html).toMatch(/<button[^>]*aria-expanded="false"/);
			expect(html).toContain("Soru");
			expect(html).toContain("cevap");
		});

		it("hides the answer while closed", () => {
			const content = html.match(
				/<div[^>]*data-slot="accordion-content"[^>]*>/,
			);

			expect(content?.[0]).toContain('data-state="closed"');
			expect(content?.[0]).toContain("data-[state=closed]:hidden");
		});

		it("falls back to a Turkish title", () => {
			expect(render(":::accordion\nx\n:::")).toContain("Ayrıntılar");
		});
	});

	describe("callouts", () => {
		it("renders info and warning with Turkish labels", () => {
			expect(render(":::info\nnot\n:::")).toMatch(/Bilgi.*not/s);
			expect(render(":::warning\ndikkat\n:::")).toMatch(/Uyarı.*dikkat/s);
		});

		it("uses a given title", () => {
			expect(render(':::warning{title="Dikkat!"}\nx\n:::')).toContain(
				"Dikkat!",
			);
		});
	});

	describe("tables and footnotes", () => {
		it("renders a GFM table", () => {
			const html = render("| a | b |\n|---|---|\n| 1 | 2 |");
			expect(html).toContain("<table");
			expect(html).toContain("<th");
			expect(html).toContain(">2<");
		});

		it("labels footnotes in Turkish", () => {
			const html = render("Metin[^1]\n\n[^1]: Açıklama");
			expect(html).toContain("Dipnotlar");
			expect(html).toContain("Açıklama");
			expect(html).toContain("dipnotun metindeki yerine dön");
			expect(html).not.toContain("Footnotes");
			expect(html).not.toContain("Back to");
		});
	});

	describe("what must not get through", () => {
		it("does not pass raw HTML", () => {
			const html = render(
				'<script>alert(1)</script><img src=x onerror=alert(1)><div onclick="x()">k</div>',
			);
			expect(html).not.toContain("<script");
			expect(html).not.toContain("onerror");
			expect(html).not.toContain("onclick");
		});

		it("does not pass javascript: addresses", () => {
			const html = render(
				"[a](javascript:alert(1)) [b](JaVaScRiPt:alert(1)) [c](data:text/html,x) ![d](javascript:alert(1))",
			);
			expect(html).not.toMatch(/javascript:/i);
			expect(html).not.toContain('href="data:');
		});

		it("keeps http, https and mailto links", () => {
			const html = render("[a](https://x.com) [b](mailto:a@b.com)");
			expect(html).toContain('href="https://x.com"');
			expect(html).toContain('href="mailto:a@b.com"');
		});

		it("marks outside links", () => {
			expect(render("[a](https://x.com)")).toContain("noopener");
		});

		it("drops attributes a block does not keep", () => {
			const html = render(
				':::info{onclick="x()" style="color:red" title="T" class="evil"}\nx\n:::',
			);
			expect(html).not.toContain("onclick");
			expect(html).not.toContain("color:red");
			expect(html).not.toContain("evil");
		});

		it("cuts a very long block title", () => {
			const html = render(`:::accordion{title="${"a".repeat(500)}"}\nx\n:::`);
			expect(html).not.toContain("a".repeat(121));
		});
	});
});

describe("Kod card", () => {
	const source = 'Önce.\n\n:::kod{code="010121000000"}\n:::\n';
	const draw = (cards: KodCards) =>
		renderToStaticMarkup(<Markdown source={source} kodCards={cards} />);

	it("shows the loaded name and links to the Kod", () => {
		const html = draw({ "010121000000": { name: "Damızlıklar" } });
		expect(html).toContain("Damızlıklar");
		expect(html).toContain('href="/tarife/010121000000"');
		expect(html).not.toContain("data-gone");
	});

	it("fades a Kod that has left the Geçerli Sürüm", () => {
		const html = draw({ "010121000000": null });
		expect(html).toContain("data-gone");
		expect(html).toContain("Geçerli Sürüm");
		expect(html).not.toContain("href=");
	});

	it("shows only the number where nothing was loaded", () => {
		const html = draw({});
		expect(html).toContain("0101.21.00.00.00");
		expect(html).toContain('href="/tarife/010121000000"');
	});

	it("keeps a card with a bad code as typed", () => {
		const html = renderToStaticMarkup(
			<Markdown source={':::kod{code="x<script>"}\n:::'} />,
		);
		expect(html).not.toContain("data-kod");
		expect(html).not.toContain("<script");
	});

	it("names the Kods to load, once each", () => {
		expect(
			kodCardCodes(
				':::kod{code="0101"}\n:::\n\n:::kod{code="0101"}\n:::\n:::kod{code="x"}\n:::\n  :::kod{title="a" code="02"}\n:::',
			),
		).toEqual(["0101", "02"]);
	});
});
