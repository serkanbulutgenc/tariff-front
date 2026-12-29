import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { messages } from "#/lib/messages";
import type { Rate } from "#/lib/rates";
import { CountryPicker } from "./country-picker";
import { RatesTable } from "./rates-table";

const countries = [
	{ code: "ID", name: "Endonezya" },
	{ code: "MY", name: "Malezya" },
	{ code: "XK", name: "Kosova" },
];

const rate = (
	code: string,
	name: string,
	members: [string, string?][] = [],
): Rate => ({
	group: { code, name, description: `${name} açıklaması` },
	calculable: true,
	rate: "10",
	raw: null,
	emy_rate: null,
	members: members.map(([country, note]) => ({ country, note: note ?? null })),
});

const rates = [
	rate("DU", "Diğer Ülkeler"),
	rate("MLZ", "Malezya sütunu", [["MY"]]),
	rate("D_8", "D-8 ülkeleri", [["ID"], ["MY", "EK-1 hariç"]]),
	rate("OTDU", "ÖTDÜ"),
];

/** The page as parsed rows, by the group name each one starts with. */
function render(code?: string, shown = rates) {
	const html = renderToStaticMarkup(
		<RatesTable
			rates={shown}
			disclaimer="Bağlayıcı değildir."
			membership={{
				countries,
				chosen: countries.find((country) => country.code === code),
				picker: null,
			}}
		/>,
	);
	const rows = html.match(/<tr[\s\S]*?<\/tr>/g)?.slice(1) ?? [];
	const row = (name: string) =>
		rows.find((part) => part.includes(`font-semibold">${name}</span>`)) ?? "";
	const marked = shown
		.map((item) => item.group.name)
		.filter((name) => row(name).includes(messages.ulke.highlighted));
	const summary = (
		html.match(/<output[\s\S]*?<\/output>/)?.[0] ?? ""
	).replaceAll("&#x27;", "'");
	return { html, row, marked, summary };
}

describe("RatesTable with membership", () => {
	it("highlights every group with the Ülke, and says so", () => {
		const { marked, summary } = render("MY");
		expect(marked).toEqual(["Malezya sütunu", "D-8 ülkeleri"]);
		expect(summary).toContain("Malezya sütunu; D-8 ülkeleri");
		expect(summary).toContain(messages.ulke.found);
		expect(summary).toContain("bağlayıcı değildir");
		expect(summary).toContain("menşe ispatı");
		expect(summary).toContain("Dipnotlar");
	});

	it("highlights DU when no group of the GTİP has the Ülke", () => {
		const { marked, summary } = render("XK");
		expect(marked).toEqual(["Diğer Ülkeler"]);
		expect(summary).toContain("görünmüyor");
	});

	it("says so when no group has the Ülke and there is no DU row", () => {
		const { marked, summary } = render("XK", rates.slice(1));
		expect(marked).toEqual([]);
		expect(summary).toContain(messages.ulke.noGroup);
		expect(summary).not.toContain(messages.ulke.general);
		expect(summary).toContain("menşe ispatı");
	});

	it("highlights and says nothing before a choice", () => {
		const { marked, summary } = render();
		expect(marked).toEqual([]);
		expect(summary).toBe('<output class="block"></output>');
	});

	it("replaces a description with the member list, flags beside names", () => {
		const { row } = render();
		const d8 = row("D-8 ülkeleri");
		expect(d8).not.toContain("açıklaması");
		expect(d8).toContain(`${messages.ulke.members} (2)`);
		expect(d8).toContain('aria-expanded="false"');
		// In a `th`, which may not contain a heading.
		expect(d8).not.toContain("<h3");
		expect(d8).toContain("Endonezya");
		expect(d8).toContain("Malezya");
		expect(d8.match(/<img [^>]*alt=""/g)).toHaveLength(2);
		expect(d8).toContain(".svg");
	});

	it("keeps the description of a group without members", () => {
		const { row } = render();
		expect(row("Diğer Ülkeler")).toContain("Diğer Ülkeler açıklaması");
		expect(row("Diğer Ülkeler")).not.toContain(messages.ulke.membersUnknown);
		expect(row("ÖTDÜ")).toContain("ÖTDÜ açıklaması");
		expect(row("ÖTDÜ")).toContain(messages.ulke.membersUnknown);
	});

	it("shows the chosen Ülke's note outside the closed list", () => {
		const note = (html: string) => html.replace(/<ul[\s\S]*<\/ul>/, "");
		expect(note(render("MY").row("D-8 ülkeleri"))).toContain("EK-1 hariç");
		expect(note(render("ID").row("D-8 ülkeleri"))).not.toContain("EK-1 hariç");
		expect(render().row("D-8 ülkeleri")).toContain("EK-1 hariç");
	});

	it("shows a group's only Ülke without a list to open", () => {
		const row = render().row("Malezya sütunu");
		expect(row).toContain("Malezya</span>");
		expect(row).toContain("<img");
		expect(row).not.toContain("<button");
		expect(row).not.toContain(messages.ulke.members);
	});

	it("says a chosen only Ülke's note once", () => {
		const one = [rate("MLZ", "Malezya sütunu", [["MY", "EK-1 hariç"]])];
		const row = render("MY", one).row("Malezya sütunu");
		expect(row.match(/EK-1 hariç/g)).toHaveLength(1);
		expect(row).toContain("font-bold");
	});

	// The e2e tests find the warning and a Menşe Grubu's row by role and name.
	it("adds no second note or table", () => {
		const { html } = render("MY");
		expect(html.match(/role="note"/g)).toHaveLength(1);
		expect(html.match(/<table/g)).toHaveLength(1);
		expect(html).not.toContain("Menşe Grubu</label>");
	});
});

describe("RatesTable without membership", () => {
	it("has no picker, no lists and no unknown members", () => {
		const html = renderToStaticMarkup(
			<RatesTable rates={rates} disclaimer="x" />,
		);
		expect(html).not.toContain("<output");
		expect(html).not.toContain("aria-expanded");
		expect(html).not.toContain(messages.ulke.membersUnknown);
		expect(html).toContain("D-8 ülkeleri açıklaması");
	});
});

describe("CountryPicker", () => {
	const picker = (chosen?: (typeof countries)[number]) =>
		renderToStaticMarkup(
			<CountryPicker
				countries={countries}
				chosen={chosen}
				onChange={() => {}}
			/>,
		);

	it("is a button named by its label and value", () => {
		const html = picker();
		expect(html).toMatch(/<button[^>]*aria-labelledby="[^"]+ [^"]+"/);
		expect(html).toContain(messages.ulke.choose);
		expect(html).not.toContain(messages.ulke.clear);
	});

	it("shows the chosen Ülke with its flag, and can clear it", () => {
		const html = picker(countries[2]);
		expect(html).toContain("Kosova");
		expect(html).toContain("<img");
		expect(html).toContain(messages.ulke.clear);
	});
});
