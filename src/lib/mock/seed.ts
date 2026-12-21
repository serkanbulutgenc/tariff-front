import type { EditionRow, MockUser, Post } from "./types";

/** Sample posts. They explain how to read the tariff; none states a rule. */
export const seedPosts: Post[] = [
	{
		id: "p1",
		slug: "gtip-kodu-nasil-okunur",
		title: "GTİP kodu nasıl okunur?",
		summary:
			"On iki haneli kodun grupları: fasıl, pozisyon, alt pozisyon ve ulusal alt kırılımlar.",
		paragraphs: [
			"GTİP kodu, Tarife Ağacı'nda eşyanın yerini gösterir. İlk dört hane pozisyonu, ilk iki hane faslı verir; sonraki haneler eşyayı daha ayrıntılı gruplara böler.",
			"Kodu okurken en uçtan başlayın: önce fasla bakın, sonra pozisyonun ve alt pozisyonun tanımını okuyun. Tam tanım, üst grupların adlarını da içerir.",
			"Bir kod bu sitede 8703.23.19.00.00 gibi noktalı yazılır. Adreslerde noktasız hâli kullanılır.",
		],
		codes: ["8703"],
		status: "published",
		author: "Editör",
		publishedAt: "2026-03-04",
	},
	{
		id: "p2",
		slug: "mensei-gruplari",
		title: "Menşe grupları ne anlama gelir?",
		summary:
			"Aynı GTİP için oranların neden menşe grubuna göre değiştiğini örneklerle anlatır.",
		paragraphs: [
			"Gümrük Vergisi oranı, eşyanın menşeine göre farklı olabilir. Oran tablosunda her menşe grubu ayrı bir satırdır; 'Diğer Ülkeler' satırı her sürümde bulunur.",
			"Hesaplayıcıda yalnızca oranı hesaplanabilen gruplar sunulur. Koşullu veya bileşik oranlar için bu sitede tahmin yapılmaz.",
		],
		codes: ["6403", "8703"],
		status: "published",
		author: "Editör",
		publishedAt: "2026-03-18",
	},
	{
		id: "p3",
		slug: "cif-degeri-nedir",
		title: "CIF değeri nedir, hesapta nasıl kullanılır?",
		summary:
			"Mal bedeli, sigorta ve navlunun toplamı olan CIF değeri vergi hesabının başlangıcıdır.",
		paragraphs: [
			"CIF değeri, eşyanın mal bedeli ile varış yerine kadar olan sigorta ve navlun bedellerinin toplamıdır. Hesaplayıcı bu değeri TL olarak ister.",
			"Girdiğiniz değer ve seçtiğiniz KDV oranı hesabın iki girdisidir; sonuçta her satırın kaynağı (veriden, seçiminiz, girdiniz) gösterilir.",
		],
		codes: [],
		status: "published",
		author: "Editör",
		publishedAt: "2026-04-02",
	},
	{
		id: "p4",
		slug: "hesaba-dahil-olmayanlar",
		title: "Hesaba dahil olmayan yükümlülükler",
		summary:
			"EMY, Damga Vergisi, ÖTV, gözetim ve anti-damping neden hesap sonucunda yer almaz?",
		paragraphs: [
			"Bu sitedeki hesap Gümrük Vergisi, İlave Gümrük Vergisi ve KDV ile sınırlıdır. Diğer yükümlülükler eşyaya ve işleme göre değiştiği için hesaba katılmaz.",
			"Sonuç tablosundaki 'Hesaba dahil değil' satırları bu kalemleri hatırlatır. İşlem yapmadan önce güncel metinleri esas alın.",
		],
		codes: [],
		status: "published",
		author: "Editör",
		publishedAt: "2026-04-21",
	},
	{
		id: "p5",
		slug: "cetvel-surumu",
		title: "Cetvel Sürümü: her yılın ayrı tarifesi",
		summary:
			"Sitede yalnızca Geçerli Sürüm gösterilir; bir kodun yılları arasındaki farklar bu yüzden görünmez.",
		paragraphs: [
			"Her takvim yılının Tarife Ağacı ve oranları ayrı bir sürümdür. Bir kod yıldan yıla değişebilir ya da kalkabilir.",
			"Eski bir adrese giderseniz kod bulunamayabilir; arama kutusuyla yeni kodu bulabilirsiniz.",
		],
		codes: [],
		status: "published",
		author: "Editör",
		publishedAt: "2026-05-06",
	},
	{
		id: "p6",
		slug: "ayakkabi-pozisyonlari",
		title: "Ayakkabılarda pozisyon seçimi (taslak)",
		summary: "Yayına hazırlanıyor.",
		paragraphs: ["Taslak metin."],
		codes: ["6403", "6404"],
		status: "draft",
		author: "Editör",
		publishedAt: "2026-06-01",
	},
];

export const seedUsers: MockUser[] = [
	{
		id: "u1",
		name: "Yönetici",
		email: "admin@example.com",
		role: "admin",
		status: "active",
		joinedAt: "2026-01-12",
		savedCount: 3,
	},
	{
		id: "u2",
		name: "Ayşe Demir",
		email: "ayse@example.com",
		role: "user",
		status: "active",
		joinedAt: "2026-02-03",
		savedCount: 14,
	},
	{
		id: "u3",
		name: "Mehmet Kaya",
		email: "mehmet@example.com",
		role: "user",
		status: "active",
		joinedAt: "2026-03-19",
		savedCount: 6,
	},
	{
		id: "u4",
		name: "Elif Şahin",
		email: "elif@example.com",
		role: "user",
		status: "disabled",
		joinedAt: "2026-04-08",
		savedCount: 0,
	},
	{
		id: "u5",
		name: "Can Yıldız",
		email: "can@example.com",
		role: "user",
		status: "active",
		joinedAt: "2026-05-27",
		savedCount: 22,
	},
];

export const seedEditions: EditionRow[] = [
	{
		year: 2026,
		status: "current",
		importedAt: "2026-01-05",
		nodeCount: 17640,
		rateCount: 61230,
	},
	{
		year: 2027,
		status: "draft",
		importedAt: "2026-12-10",
		nodeCount: 17702,
		rateCount: 0,
	},
	{
		year: 2025,
		status: "archive",
		importedAt: "2025-01-06",
		nodeCount: 17511,
		rateCount: 60874,
	},
];
