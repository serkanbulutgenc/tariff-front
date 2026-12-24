import { describe, expect, it } from "vitest";
import { codeName, pathTitles, titleCase, withTitle } from "./titles";

describe("titleCase", () => {
	it.each([
		["CANLI HAYVANLAR", "Canlı Hayvanlar"],
		[
			"CANLI HAYVANLAR VE HAYVANSAL ÜRÜNLER",
			"Canlı Hayvanlar ve Hayvansal Ürünler",
		],
		["İPLİKLER; IHLAMUR", "İplikler; Ihlamur"],
		[
			"VE BENZERLERİ (BAŞKA YERDE OLMAYAN)",
			"Ve Benzerleri (Başka Yerde Olmayan)",
		],
		["KÂĞIT VEYA KARTON İLE İLGİLİ", "Kâğıt veya Karton ile İlgili"],
		["TÜRKİYE'NİN ÜRÜNLERİ-PARÇALARI", "Türkiye'nin Ürünleri-Parçaları"],
	])("reads %s as %s", (name, expected) => {
		expect(titleCase(name)).toBe(expected);
	});

	it("lowers the small words of a title that is not all capitals", () => {
		expect(titleCase("Etler Ve Yenilen Sakatat Veya İle İlgili")).toBe(
			"Etler ve Yenilen Sakatat veya ile İlgili",
		);
	});

	it("keeps a name that is not all capitals", () => {
		expect(titleCase("Canlı atlar (PVC):")).toBe("Canlı atlar (PVC):");
	});
});

describe("where titles are", () => {
	it("rewrites a Fasıl's name, not a lower Kod's", () => {
		expect(codeName("01", "CANLI HAYVANLAR")).toBe("Canlı Hayvanlar");
		expect(codeName("0101", "PVC")).toBe("PVC");
		expect(codeName(null, "PVC")).toBe("PVC");
	});

	it("rewrites a Bölüm row", () => {
		expect(
			withTitle({ kind: "section", code: null, name: "CANLI HAYVANLAR" }).name,
		).toBe("Canlı Hayvanlar");
		expect(withTitle({ kind: "grouping", code: null, name: "PVC:" }).name).toBe(
			"PVC:",
		);
	});

	it("rewrites the Bölüm and Fasıl of a path only", () => {
		expect(pathTitles("CANLI HAYVANLAR › CANLI HAYVANLAR › PVC")).toBe(
			"Canlı Hayvanlar › Canlı Hayvanlar › PVC",
		);
	});
});
