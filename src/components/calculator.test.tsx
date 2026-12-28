import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { messages } from "#/lib/messages";
import type { Rate } from "#/lib/rates";
import { Calculator } from "./calculator";

const us = { code: "US", name: "Amerika Birleşik Devletleri" };
const meta = {
	edition: 2026,
	disclaimer: "x",
	kdv_rates: ["20"],
	default_kdv_rate: "20",
};

const rate = (code: string, raw: string | null = null): Rate => ({
	group: { code, name: `${code} grubu`, description: "" },
	calculable: raw === null,
	rate: raw === null ? "10" : null,
	raw,
	emy_rate: null,
	members: [],
});

// Without a CIF value nothing is asked of the API.
const render = (rates: Rate[], listed = true) =>
	renderToStaticMarkup(
		<Calculator
			code="010121000000"
			rates={rates}
			meta={meta}
			search={{}}
			country="US"
			membership={
				listed ? { countries: [us], chosen: us, picker: null } : undefined
			}
		/>,
	).replaceAll("&#x27;", "'");

const submit = /<button[^>]*type="submit"[^>]*>/;

describe("Calculator by Ülke", () => {
	it("calculates nothing without a group or a DU rate", () => {
		const html = render([rate("AB")]);

		expect(html).toContain(messages.ulke.noGroup);
		expect(html).toContain(messages.calculator.countryBlocked);
		expect(html.match(submit)?.[0]).toContain('disabled=""');
		expect(html).not.toContain('<select id="_R_0_-group');
	});

	it("shows the text of a DU rate that cannot be calculated", () => {
		const html = render([rate("DU", "30 (1)"), rate("AB")]);

		expect(html).toContain(messages.ulke.generalApplies);
		expect(html).toContain("30 (1)");
		expect(html).toContain(messages.calculator.countryBlocked);
		expect(html.match(submit)?.[0]).toContain('disabled=""');
	});

	it("keeps the Ülke of the address while the list is missing", () => {
		expect(render([rate("DU")], false)).toContain(
			'<input type="hidden" name="ulke" value="US"/>',
		);
	});
});
