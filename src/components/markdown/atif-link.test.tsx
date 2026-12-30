import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Atiflar } from "#/lib/atif-query";
import { Markdown, type Self } from "./markdown";

const atiflar: Atiflar = {
	codes: {
		"3303": {
			asked: "3303",
			code: "330300",
			name: "Parfümler",
			parents: ["Uçucu yağlar"],
		},
	},
	sections: { "16": "Makinalar" },
};

const render = (source: string, self?: Self) =>
	renderToStaticMarkup(
		<Markdown source={source} atiflar={atiflar} self={self} />,
	);

describe("the links of a text", () => {
	it("are real links in the server render, to the Kod that answers", () => {
		const html = render("33.03 ve XVI. Bölüm'e giren");
		expect(html).toContain('href="/tarife/330300"');
		expect(html).toContain(">33.03</a>");
		expect(html).toContain('href="/bolum/16"');
	});

	it("leave a mention with no target, and the page's own, as text", () => {
		expect(render("99.99")).not.toContain("<a");
		expect(render("33.03", { code: "330300" })).not.toContain("<a");
		expect(render("XVI. Bölüm", { section: 16 })).not.toContain("<a");
	});

	it("stay text until the targets are known", () => {
		expect(renderToStaticMarkup(<Markdown source="33.03" />)).toContain("<p");
		expect(renderToStaticMarkup(<Markdown source="33.03" />)).not.toContain(
			"<a",
		);
	});

	it("give a Yönetici's own link the card, at the Kod that answers", () => {
		const html = render("[parfüm](/tarife/3303) [x](/tarife/9999)");
		expect(html).toContain('href="/tarife/330300"');
		expect(html).toContain('href="/tarife/9999"');
	});
});
