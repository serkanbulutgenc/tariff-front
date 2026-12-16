/** Every user-facing UI string lives here. */
export const messages = {
	app: {
		title: "GTİP Tarife Bilgi",
	},
	home: {
		heading: "GTİP Tarife Bilgi Uygulaması",
		sections: "Bölümler",
		notPublished: "Tarife verisi henüz yayınlanmadı.",
	},
	seo: {
		/** Ends a page title, before the edition's year. */
		titleSuffix: "GTİP",
	},
	tariff: {
		home: "Ana sayfa",
		breadcrumb: "İçerik yolu",
		edition: "Cetvel Sürümü",
		section: "Bölüm",
		fullDefinition: "Tam tanım",
		children: "Alt kalemler",
	},
	notFound: {
		heading: "Sayfa bulunamadı",
		homeLink: "Ana sayfaya dön",
	},
	error: {
		heading: "Bir hata oluştu",
		retry: "Yeniden dene",
	},
	rates: {
		heading: "Gümrük Vergisi oranları",
		group: "Menşe Grubu",
		rate: "Oran",
		emy: "Ek Mali Yükümlülük (EMY)",
		notCalculable: "Hesaplanamıyor",
		none: "—",
	},
} as const;
