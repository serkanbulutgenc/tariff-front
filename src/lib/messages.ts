/** Every user-facing UI string lives here. */
export const messages = {
	stamp: "Bilgi amaçlıdır",
	app: {
		title: "GTİP Tarife Bilgi",
		skipToContent: "İçeriğe geç",
	},
	nav: {
		main: "Ana gezinti",
		tarife: "Tarife",
		about: "Hakkında",
		menu: "Menü",
		openMenu: "Menüyü aç",
		closeMenu: "Menüyü kapat",
		account: "Hesabım",
		visitorMenu: "Giriş ve kayıt",
		signedInAs: "Giriş yapılan hesap",
	},
	theme: {
		label: "Tema",
		system: "Sistem",
		light: "Açık",
		dark: "Koyu",
	},
	footer: {
		/** Only while `meta` cannot be read: its first sentence. */
		disclaimerFallback: "Bu bilgiler bağlayıcı değildir.",
		aboutLink: "Hakkında",
	},
	about: {
		heading: "Hakkında",
		intro:
			"GTİP Tarife Bilgi, Türk Gümrük Tarife Cetveli'ni (GTİP) ve ilgili vergi bilgilerini sorgulamak ve yaklaşık vergi yükünü hesaplamak için hazırlanmış bir uygulamadır.",
		sections: {
			notBinding: {
				heading: "Bilgiler bağlayıcı değildir",
				body: {
					scope:
						"Bu sitedeki bilgiler ve hesap sonuçları yalnızca bilgilendirme amaçlıdır; bağlayıcı değildir ve resmî belge yerine geçmez.",
					verify:
						"İşlem yapmadan önce Resmî Gazete'de yayımlanan güncel metinleri esas alın, gerektiğinde bir gümrük müşavirine danışın.",
				},
			},
			data: {
				heading: "Veriler",
				body: {
					edition:
						"Her takvim yılının Tarife Ağacı ve oranları ayrı bir Cetvel Sürümü'dür. Sitede yalnızca Geçerli Sürüm gösterilir.",
					rates:
						"Gümrük Vergisi oranları İthalat Rejimi Kararı'nın I, II, III ve IV sayılı listelerine dayanır. Koşullu, dipnotlu ya da bileşik oranlar için tahmin yapılmaz.",
					unverified:
						"Oranlar, Resmî Gazete'de yayımlanan metinle karşılaştırılarak doğrulanmamıştır.",
				},
			},
			calculation: {
				heading: "Hesaba dahil olmayanlar",
				body: {
					excluded:
						"Ek Mali Yükümlülük (EMY), Damga Vergisi, ÖTV, gözetim ve anti-damping önlemleri vergi hesabına dahil değildir.",
					chosen:
						"İlave Gümrük Vergisi (İGV) oranı veriden gelmez; yalnızca sizin girdiğiniz oran hesaba katılır. KDV oranını da siz seçersiniz.",
				},
			},
		},
	},
	// The Aydınlatma Metni (/gizlilik). NOT READ BY A LAWYER: before membership
	// goes live (serkanbulutgenc/tariff-infra#74) a person must read all of it and
	// replace every <...> placeholder. The page shows a draft warning while any is
	// left.
	privacy: {
		title: "Aydınlatma Metni",
		draft:
			"Taslak: bu metin henüz tamamlanmadı ve hukuki incelemeden geçmedi. < > içindeki alanlar doldurulacak.",
		intro:
			"Bu metin, GTİP Tarife Bilgi'de hangi verilerin tutulduğunu, nerede saklandığını ve ne zaman silindiğini açıklar.",
		sections: {
			controller: {
				heading: "Veri sorumlusu ve iletişim",
				body: {
					controller: "Veri sorumlusu: GtipTr.net.",
					contact: "İletişim e-postası: bilgi@gtiptr.net.",
					requests:
						"Kişisel verilerinizle ilgili erişim, silme ve düzeltme başvurularınızı bu adrese gönderebilirsiniz; 30 gün içinde yanıtlanır.",
				},
			},
			legal: {
				heading: "Hukuki sebep ve haklarınız",
				body: {
					basis:
						"E-posta adresiniz, parolanızın özeti, Favorileriniz, Listeleriniz ve Son Ziyaretleriniz, kayıt formu ve sitedeki işlemleriniz yoluyla elektronik ortamda toplanır. Bunlar, Hesabınızı açmak ve üyelik özelliklerini sunmak için, bir sözleşmenin kurulması ve ifası sebebine (KVKK m.5/2-c) dayanarak işlenir.",
					security:
						"Kötüye kullanımı sınırlamak için kayıt, giriş ve parola sıfırlama denemelerinde IP adresiniz bir deneme sayacında en çok 1 saat tutulur; hataları gidermek için de teknik hata kayıtları tutulur. Bunlar meşru menfaat sebebine (KVKK m.5/2-f) dayanarak işlenir.",
					rights:
						"KVKK'nın 11. maddesine göre; verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi isteme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, silinmesini veya yok edilmesini ve bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme, yalnızca otomatik sistemlerle analiz sonucu aleyhinize çıkan bir sonuca itiraz etme ve kanuna aykırı işleme nedeniyle uğradığınız zararın giderilmesini isteme haklarına sahipsiniz.",
					complaint:
						"Başvurunuz reddedilirse, yanıt yetersiz bulunursa ya da süresinde yanıtlanmazsa Kişisel Verileri Koruma Kurulu'na şikâyette bulunabilirsiniz: yanıtı öğrendiğiniz tarihten itibaren 30 gün ve her durumda başvuru tarihinden itibaren 60 gün içinde.",
					transfer:
						"Sunucu barındırma, yedekleme, e-posta gönderimi ve hata takibi için veriler yurt dışındaki hizmet sağlayıcılara aktarılır; ayrıntılar “Yedekler ve yurt dışı” bölümündedir. Aktarımın dayanağı (KVKK m.9): <AKTARIM-DAYANAĞI>.",
				},
			},
			retention: {
				heading: "Saklama ve silme",
				body: {
					unverified:
						"E-postası doğrulanmayan kayıt 7 gün sonra silinir; bu sürede yalnızca e-posta adresi tutulur.",
					account: "Hesap verisi, Hesap silinene kadar tutulur.",
					own: "Verilerinizi Hesabım sayfasından parolanızla indirebilir ya da Hesabınızı silebilirsiniz; silme hemen yapılır ve geri alınamaz.",
					ledger:
						"Silinen Hesabın yalnızca numarası ve silinme tarihi, yedekten geri yüklemede yeniden silinebilmesi için 31 gün tutulur.",
					recents:
						"Üye Son Ziyaretleri: Hesabınızda son açtığınız en çok 50 kalem tutulur; bu listeyi Son Ziyaretler sayfasından temizleyebilirsiniz.",
					inactive:
						"2 yıl boyunca hiç giriş yapılmayan Hesap'a uyarı e-postası gönderilir; 30 gün içinde giriş yapılmazsa Hesap silinir.",
					backups:
						"Silinen veriler yedeklerden en geç yaklaşık 30 günde düşer.",
				},
			},
			backups: {
				heading: "Yedekler ve yurt dışı",
				body: {
					server:
						"Sitenin sunucusu yurt dışındadır; Hesap verileriniz bu sunucudaki veritabanında tutulur.",
					drive:
						"Veritabanının yedeği, yurt dışında bulunan Google Drive'da şifreli olarak tutulur.",
					mail: "Doğrulama kodu, parola sıfırlama ve Hesap bildirimi e-postaları GoDaddy'nin e-posta hizmeti aracılığıyla gönderilir; bunun için e-posta adresiniz ve iletinin içeriği GoDaddy'ye aktarılır.",
					errors:
						"Sitede bir hata oluştuğunda sunucularımız hata kaydını yurt dışındaki Sentry hizmetine (Avrupa Birliği, Almanya) gönderir; kullanıcı bilgisi, çerezler ve istek içeriği gönderilmeden önce çıkarılır.",
					mailAbroad:
						"GoDaddy, Amerika Birleşik Devletleri merkezli bir şirkettir ve verileri ülkeler arasında aktarabileceğini belirtir; dolayısıyla veriler yurt dışına aktarılır.",
				},
			},
			storage: {
				heading: "Çerezler ve yerel depolama",
				body: {
					theme:
						"Koyu mod çerezi: açık ya da koyu temayı seçerseniz tercihiniz tarayıcınızda bir çerezde bir yıl saklanır.",
					session:
						"Oturum belirteci: giriş yaptığınızda tarayıcınızın yerel depolamasında saklanır.",
					recents:
						"Ziyaretçi Son Ziyaretleri: hesapsız kullanımda son açtığınız en çok 50 kalem yalnızca tarayıcınızda saklanır. Aynı tarayıcıda giriş yaptığınızda bu liste Hesabınıza aktarılır ve tarayıcıdan silinir.",
					tracking: "Analitik ve üçüncü taraf izleme kullanılmaz.",
				},
			},
		},
	},
	home: {
		sections: "Bölümler",
		notPublished: "Tarife verisi henüz yayınlanmadı.",
		/** The landing page's opening sheet. */
		lead: "Gümrük tarifesinde kodu bulun, vergi yükünü tahmin edin.",
		intro:
			"Bir GTİP koduna ya da eşya adına göre arayın, oranları okuyun ve yaklaşık ithalat vergisini hesaplayın. Koşullu oranlar tahmin edilmez.",
		searchLabel: "GTİP kodu ya da eşya adı ile ara",
		stepsLabel: "Nasıl çalışır",
		steps: {
			find: "Bul",
			findText: "Kodu numarasından ya da eşyanın adından bulun.",
			read: "Oku",
			readText: "Kodun gümrük vergisi oranlarını listeleriyle görün.",
			calculate: "Hesapla",
			calculateText: "Bir sevkiyat için yaklaşık vergi yükünü hesaplayın.",
		},
		browse: "Tarifeye göz atın",
		browseText: "Bölümden fasla, pozisyondan koda tarifenin ağacında gezinin.",
		browseLink: "Bölümlere git",
		sectionCount: "Bölüm",
	},
	/** The tariff's own index: the sections. */
	tarifeIndex: {
		heading: "Tarife Bölümleri",
		title: "Tarife Bölümleri",
		detail: "Detay",
		collapseAll: "Tümünü kapat",
		loading: "Yükleniyor…",
		loadFailed: "Bu dal yüklenemedi.",
	},
	/** The public Yazı pages. */
	yazilar: {
		heading: "Yazılar",
		navLabel: "Yazılar",
		latest: "Son Yazılar",
		all: "Tüm Yazılar",
		empty: "Henüz yayımlanmış Yazı yok.",
		published: "Yayın tarihi",
		updated: "Güncelleme tarihi",
		source: "Kaynak",
		sourceLink: "Kaynağa git",
		notBinding:
			"Bu Yazı bilgilendirme amaçlıdır; bağlayıcı değildir. Kesin bilgi için resmî kaynağa bakın.",
		linkedCodes: "Bağlı Kodlar",
		related: "İlgili Yazılar",
		pagination: "Yazı sayfaları",
		previous: "Önceki",
		next: "Sonraki",
		kodCard: "Kod kartı",
		notInEdition: "Bu Kod Geçerli Sürüm'de yok.",
	},
	panel: {
		title: "Yönetim",
		overview: "Genel bakış",
		summary: "Özet",
		counts: {
			yazilar: "Yazı",
			gazette: "Resmî Gazete önerisi",
			uyeler: "Üye",
			edition: "Geçerli Sürüm",
		},
		attention: "Dikkat gerekenler",
		nothingToDo: "Dikkat gerektiren bir şey yok.",
		draftEditions: "yayınlanmamış Cetvel Sürümü var.",
		activeJobs: "tarife işi sürüyor.",
		failedJobs: "tarife işi başarısız oldu.",
		openYazilar: "Yayında olmayan ya da güncellenmemiş Yazı var.",
		gazetteWaiting: "Resmî Gazete önerisi bekliyor.",
		loadFailed: "Özet şu anda yüklenemedi.",
		backToSite: "Siteye dön",
		account: "Hesap menüsü",
		signedInAs: "Giriş yapan",
		menu: "Yönetim menüsü",
		menuHint: "Yönetim panelinin bölümleri",
		toggle: "Menüyü aç ya da kapat",
		unavailable: "Yönetim paneline şu an ulaşılamıyor.",
	},
	markdown: {
		info: "Bilgi",
		warning: "Uyarı",
		details: "Ayrıntılar",
		footnotes: "Dipnotlar",
		backToReference: "dipnotun metindeki yerine dön",
		editor: "Metin düzenleyici",
		editorLoading: "Düzenleyici yükleniyor…",
		preview: "Önizleme",
		previewEmpty: "Önizlenecek bir şey yok.",
		slashEmpty: "Eşleşen blok yok.",
		slash: {
			tabs: { label: "Sekmeler", detail: "Sekmeli içerik" },
			accordion: { label: "Akordeon", detail: "Açılıp kapanan bölüm" },
			info: { label: "Bilgi kutusu", detail: "Vurgulu bilgi notu" },
			warning: { label: "Uyarı kutusu", detail: "Dikkat çeken uyarı" },
			table: { label: "Tablo", detail: "Satır ve sütunlu tablo" },
			footnote: { label: "Dipnot", detail: "Sayfa sonuna not ekler" },
			kod: { label: "Kod kartı", detail: "Bir Kod'un adı ve bağlantısı" },
		},
		snippets: {
			firstTab: "Birinci sekme",
			secondTab: "İkinci sekme",
			content: "İçerik",
			title: "Başlık",
			info: "Bilgi metni",
			warning: "Uyarı metni",
			column: "Sütun",
			cell: "Hücre",
			footnote: "Dipnot metni",
		},
	},
	files: {
		choose: "Dosya seç",
		none: "Dosya seçilmedi",
	},
	yazi: {
		heading: "Yazılar",
		newLabel: "Yeni Yazı",
		listLabel: "Yazı listesi",
		contentLabel: "İçerik",
		editHeading: "Yazıyı düzenle",
		newTitle: "Yeni Yazı'nın başlığı",
		create: "Yazı oluştur",
		empty: "Henüz Yazı yok.",
		sources: {
			label: "Gösterilecek Yazılar",
			all: "Tümü",
			own: "Kendi Yazılarım",
			gazette: "Resmî Gazete önerileri",
		},
		gazetteEmpty: "Resmî Gazete'den çekilmiş öneri yok.",
		gazetteHint:
			"Günlük olarak Resmî Gazete fihristinden çekilen başlıklar. Metni siz yazarsınız; silinen öneri yeniden gelmez.",
		gazetteDate: "Gazete tarihi",
		backToList: "Yazılara dön",
		status: "Durum",
		published: "Yayında",
		unpublished: "Yayında değil",
		hasChanges: "Güncellenmemiş değişiklik",
		publishedAt: "Yayın tarihi",
		updatedAt: "Güncelleme tarihi",
		savedAt: "Son kayıt",
		previous: "Önceki",
		next: "Sonraki",
		saving: "Kaydediliyor…",
		notSaved: "Kaydedilmedi",
		saved: "Kaydedildi",
		fields: {
			title: "Başlık",
			slug: "Adres (slug)",
			summary: "Özet",
			body: "Metin",
			cover: "Kapak görseli",
			sourceUrl: "Kaynak bağlantısı",
			codes: "Bağlı Kodlar",
		},
		slugHint: "Başlıktan üretilir; yayınlanana kadar değiştirebilirsiniz.",
		slugLocked: "Yayınlanmış bir Yazı'nın adresi değişmez.",
		bodyHint:
			"Markdown biçiminde yazın. Sekme, akordeon, kutu, tablo ve dipnot eklemek için / yazın.",
		addCode: "Kod ekle",
		removeCode: "Kodunu çıkar",
		unknownCode: "Kod bulunamadı.",
		vanishedCode: "Geçerli Sürüm'de yok",
		publish: "Yayınla",
		update: "Güncelle",
		unpublish: "Yayından kaldır",
		delete: "Sil",
		deleteTitle: "Yazı silinsin mi?",
		deleteWarning: "Yazı kalıcı olarak silinir; bu işlem geri alınamaz.",
		confirmDelete: "Kalıcı olarak sil",
		cancel: "Vazgeç",
		leave: "Kaydedilmemiş değişiklikler kaybolacak. Sayfadan ayrılınsın mı?",
		failed: "İşlem tamamlanamadı. Biraz sonra yeniden deneyin.",
		noAccess: "Yönetici oturumunuz sona ermiş. Yeniden giriş yapın.",
		problems: {
			title: "Başlık boş olamaz.",
			url: "http:// ya da https:// ile başlayan bir adres girin.",
			cover:
				"Kapak görseli yüklenmiş bir görsel olmalı. Kaldırıp yeniden yükleyin.",
		},
		upload: {
			file: "Dosya ekle",
			fileHint:
				"JPEG, PNG, WebP, PDF, DOCX ya da XLSX; en çok 10 MB. Metinde imlecin olduğu yere eklenir.",
			uploading: "Yükleniyor…",
			tooLarge: "Dosya en çok 10 MB olabilir.",
			coverChoose: "Kapak görseli yükle",
			coverHint: "JPEG, PNG ya da WebP; en çok 10 MB.",
			coverRemove: "Kapak görselini kaldır",
			coverNone: "Kapak görseli yok.",
		},
	},
	totp: {
		heading: "Doğrulayıcı uygulama",
		enter: "Doğrulayıcı uygulamanızdaki 6 haneli kodu girin.",
		setup:
			"Kare kodu doğrulayıcı uygulamanızla okutun ya da anahtarı elle girin, sonra parolanızı ve uygulamanın gösterdiği kodu yazın.",
		qr: "Doğrulayıcı uygulama için kare kod",
		key: "Anahtar",
		add: "Kur",
		added:
			"Doğrulayıcı uygulama kuruldu. Yönetim paneli için yeniden giriş yapın.",
	},
	uyeler: {
		heading: "Üyeler",
		listLabel: "Üye listesi",
		searchLabel: "E-posta ile ara",
		/** Follows how many. */
		count: "Üye",
		empty: "Üye bulunamadı.",
		joinedAt: "Kayıt tarihi",
		lastLogin: "Son giriş",
		never: "—",
		status: "Durum",
		statuses: {
			active: "Etkin",
			unverified: "Doğrulanmamış",
			disabled: "Devre dışı",
		},
		actions: "İşlemler",
		disable: "Devre dışı bırak",
		enable: "Yeniden aç",
		delete: "Sil",
		deleteTitle: "Hesap silinsin mi?",
		deleteWarning:
			"Hesap, kayıtlı her şeyi ve bütün oturumlarıyla kalıcı olarak silinir; bu işlem geri alınamaz.",
		confirmDelete: "Kalıcı olarak sil",
		failed: "İşlem tamamlanamadı. Biraz sonra yeniden deneyin.",
		noAccess: "Yönetici oturumunuz sona ermiş. Yeniden giriş yapın.",
	},
	tarife: {
		heading: "Tarife işlemleri",
		editions: "Cetvel Sürümleri",
		noEditions: "Henüz Cetvel Sürümü yok.",
		current: "Güncel",
		published: "Yayında",
		draft: "Taslak",
		uploadHeading: "Dosyaları yükle",
		uploadHint:
			"Dosyalar herkese açık değildir; yalnızca tarife işleri okur. Her dosya için en çok:",
		fileLabels: {
			tree: "Tarife ağacı (tree.json)",
			rates: "Oranlar (rates.csv)",
			groups: "Menşe Grupları (groups.csv)",
		},
		upload: "Yükle",
		uploading: "Yükleniyor…",
		uploaded: "Dosyalar yüklendi.",
		pickFile: "En az bir dosya seçin.",
		kept: "Yüklenen dosyalar",
		noUploads: "Yüklenmiş dosya yok.",
		uploadNo: "Yükleme",
		uploadedAt: "Yüklenme",
		none: "—",
		remove: "Sil",
		runHeading: "Dene ve aktar",
		runHint:
			"Önce deneyin: deneme hiçbir şey yazmaz. Aktarma, aynı dosyalarla ve aynı yıl için başarılı bir deneme gerektirir; aktarmadan önce veritabanının dökümü alınır. Önce ağacı, sonra oranları aktarın.",
		chooseUpload: "Yükleme",
		year: "Yıl",
		operation: "İşlem",
		kinds: {
			tree: "Tarife ağacı",
			rates: "Oranlar",
			items: "Kalem bilgileri",
			publish: "Yayınlama",
			rollback: "Geri dönüş",
		},
		publish: "Yayınla",
		rollback: "Bu sürüme dön",
		publishTitle: "Cetvel Sürümü'nü yayınla",
		rollbackTitle: "Önceki Cetvel Sürümü'ne dön",
		publishWarning:
			"Yayınlanınca ziyaretçiler bu sürümü görür; arama indeksi yeniden kurulur ve kaydedilmiş kodlar yeni sürüme göre güncellenir.",
		rollbackWarning:
			"Bu sürüm yeniden Güncel olur; ziyaretçiler hemen bu sürümü görür, arama indeksi yeniden kurulur ve kaydedilmiş kodlar bu sürüme göre güncellenir.",
		typeYear: "Onaylamak için yılı yazın",
		authCode: "Doğrulayıcı uygulamadaki kod",
		authCodeHint:
			"Girişte kullandığınız kod geçerli değildir; uygulamada yeni kod göründüğünde onu girin.",
		confirmPublish: "Yayınla",
		confirmRollback: "Geri dön",
		confirming: "Gönderiliyor…",
		publishQueued: "İş sıraya alındı; ilerlemeyi İşler bölümünden izleyin.",
		yearMismatch: "Yazdığınız yıl bu sürümün yılıyla aynı değil.",
		codeShape: "Kod 6 haneli olmalı.",
		dryRun: "Dene",
		importDraft: "Taslağa aktar",
		started: "İş sıraya alındı.",
		jobsHeading: "İşler",
		noJobs: "Henüz iş yok.",
		jobNo: "İş",
		what: "Ne",
		dryRunKind: "deneme",
		importKind: "aktarma",
		states: {
			queued: "Sırada",
			running: "Çalışıyor",
			succeeded: "Tamamlandı",
			failed: "Başarısız",
		},
		busyNote:
			"Bir iş sürerken yayınlama, sürüme dönme, dosya silme ve yeni iş başlatma kapalıdır.",
		step: "Adım",
		dump: "Döküm",
		cancel: "İptal et",
		showReport: "Raporu göster",
		hideReport: "Raporu gizle",
		reportOf: "Rapor",
		noReport: "Rapor yok.",
		failed: "İşlem tamamlanamadı. Biraz sonra yeniden deneyin.",
		noAccess: "Yönetici oturumunuz sona ermiş. Yeniden giriş yapın.",
	},
	auth: {
		account: "Hesap",
		login: "Giriş yap",
		signup: "Kayıt ol",
		logout: "Çıkış yap",
		logoutFailed: "Çıkış yapılamadı, lütfen yeniden deneyin.",
		loggedIn: "Giriş yaptınız.",
		email: "E-posta",
		password: "Parola",
		passwordHint: "10 ile 128 karakter arasında.",
		noAccount: "Hesabınız yok mu? Kayıt olun",
		haveAccount: "Zaten hesabınız var mı? Giriş yapın",
		verifyHeading: "E-posta doğrulama",
		codeSent:
			"E-posta adresinize gelen 6 haneli kodu girin. Kod 15 dakika geçerlidir.",
		code: "Doğrulama kodu",
		verify: "Doğrula",
		resend: "Kodu yeniden gönder",
		resent: "Yeni kod gönderildi.",
		noResend:
			"Yeni kod gönderilemiyor. Baştan başlayıp giriş yaparak kod isteyin.",
		codeVoid:
			"Bu kod artık geçerli değil. Baştan başlayıp giriş yaparak yeni kod isteyin.",
		startOver: "Baştan başla",
		rateLimited: "Çok fazla deneme, lütfen biraz sonra tekrar deneyin.",
		errors: {
			mismatch: "E-posta veya parola hatalı.",
			incorrectCode: "Kod hatalı.",
			invalidEmail: "Geçerli bir e-posta adresi girin.",
			tooShort: "Parola en az 10 karakter olmalı.",
			tooLong: "Parola en çok 128 karakter olabilir.",
			tooCommon: "Bu parola çok yaygın; başka bir parola seçin.",
			tooSimilar: "Parola e-posta adresine çok benziyor.",
			required: "Bu alan zorunludur.",
			invalidCode: "6 haneli kodu girin.",
			wrongPassword: "Mevcut parola hatalı.",
			sameEmail: "Bu adres zaten hesabınızın adresi.",
			emailTaken: "Bu e-posta adresi kullanılamıyor.",
			inactive: "Bu Hesap devre dışı bırakılmış.",
			other: "İstek işlenemedi, lütfen yeniden deneyin.",
		},
	},
	favorites: {
		heading: "Favoriler",
		add: "Favorilere ekle",
		added: "Favorilerde",
		remove: "Çıkar",
		/** Follows the Kod. */
		removeCode: "kodunu Favorilerden çıkar",
		invite: "Favori kaydetmek için hesap gerekir.",
		empty: "Henüz Favoriniz yok. Bir kalemin sayfasından ekleyebilirsiniz.",
		unavailable: "Favoriler şu anda alınamıyor.",
		failed: "İstek işlenemedi, lütfen yeniden deneyin.",
	},
	lists: {
		heading: "Listeler",
		all: "Tüm Listeler",
		addTo: "Listeye ekle",
		/** Follows the Liste's name. */
		added: "Listeye eklendi.",
		none: "Henüz Listeniz yok.",
		createOne: "Liste oluşturun",
		invite: "Liste oluşturmak için hesap gerekir.",
		empty: "Henüz Listeniz yok.",
		emptyList: "Bu Liste boş. Bir kalemin sayfasından ekleyebilirsiniz.",
		notFound: "Liste bulunamadı.",
		newName: "Yeni Liste adı",
		create: "Oluştur",
		name: "Liste adı",
		rename: "Yeniden adlandır",
		remove: "Listeyi sil",
		confirmRemove: "Liste ve notları silinecek.",
		confirm: "Evet, sil",
		/** Follows how many. */
		entries: "kalem",
		up: "Yukarı",
		down: "Aşağı",
		/** These three follow the Kod. */
		upCode: "kodunu yukarı taşı",
		downCode: "kodunu aşağı taşı",
		removeCode: "kodunu Listeden çıkar",
		/** Follows the Kod. */
		note: "için not",
		saveNote: "Notu kaydet",
		unavailable: "Listeler şu anda alınamıyor.",
		failed: "İstek işlenemedi, lütfen yeniden deneyin.",
	},
	/** What every collection of saved Kods says. */
	saved: {
		/** Follows how many. */
		missing: "kayıtlı kodunuz yeni cetvelde yok",
		/** Around the edition's year. */
		notInEditionStart: "Bu kod",
		notInEditionEnd: "Cetvelinde yok.",
		searchByName: "Adıyla ara",
	},
	recent: {
		heading: "Son Ziyaretler",
		clear: "Son Ziyaretleri temizle",
		empty: "Henüz bir Son Ziyaretiniz yok.",
		/** Followed by the ways to get or use a Hesap. */
		browserOnly:
			"Bu liste yalnızca bu tarayıcıda tutulur; giriş yaparsanız Hesabınıza eklenir.",
		invite: "Son Ziyaretler için hesap gerekir.",
		unavailable: "Son Ziyaretler şu anda alınamıyor.",
		failed: "İstek işlenemedi, lütfen yeniden deneyin.",
	},
	account: {
		heading: "Hesabım",
		tabs: {
			password: "Parola",
			email: "E-posta",
			data: "Verilerim",
			delete: "Hesabı sil",
		},
		forgot: "Parolamı unuttum",
		resetHeading: "Parola sıfırlama",
		sendCode: "Kod gönder",
		resetSent:
			"Bu adresle bir hesap varsa 6 haneli bir kod gönderildi. Kod 15 dakika geçerlidir.",
		newPassword: "Yeni parola",
		currentPassword: "Mevcut parola",
		setPassword: "Parolayı değiştir",
		resetDone: "Parolanız değiştirildi. Yeni parolanızla giriş yapın.",
		resetVoid: "Bu kod artık geçerli değil. Yeni bir kod isteyin.",
		newCode: "Yeni kod iste",
		passwordHeading: "Parola değiştirme",
		passwordDone:
			"Parolanız değiştirildi. Diğer cihazlardaki oturumlar kapatıldı.",
		emailHeading: "E-posta değiştirme",
		currentEmail: "E-posta adresiniz",
		newEmail: "Yeni e-posta",
		changeEmail: "E-postayı değiştir",
		/** Follows the new address. */
		emailCodeSent:
			"adresine gelen 6 haneli kodu girin. Doğrulanana kadar eski adresiniz geçerlidir.",
		emailDone: "E-posta adresiniz değiştirildi.",
		emailVoid: "Bu kod artık geçerli değil. Adresi yeniden girin.",
		cancel: "Vazgeç",
		loginNeeded: "Bu sayfa için giriş yapın.",
		loggedInReset: "Giriş yapmış durumdasınız.",
		exportHeading: "Verilerim",
		exportHint:
			"E-posta adresiniz, kayıt tarihiniz, Favorileriniz, Listeleriniz ve Son Ziyaretleriniz JSON dosyası olarak iner.",
		download: "Verilerimi indir",
		downloaded: "Dosya indirildi.",
		deleteHeading: "Hesabı silme",
		deleteWarning:
			"Hesabınız, Favorileriniz, Listeleriniz, Son Ziyaretleriniz ve bütün oturumlarınız hemen silinir. Bu işlem geri alınamaz.",
		delete: "Hesabımı sil",
		deleted: "Hesabınız silindi.",
		failed: "İstek işlenemedi, lütfen yeniden deneyin.",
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
		item: {
			description: "Açıklama",
			showDescription: "Açıklamayı göster",
			hideDescription: "Açıklamayı gizle",
			facts: "Cetvel bilgileri",
			unit: "Ölçü Birimi",
			legalLimit: "Kanuni Vergi Haddi (bilgi amaçlı)",
			legalLimitNote:
				"474 sayılı Kanun'la belirlenmiş yüzdedir. Uygulanan Gümrük Vergisi değildir ve vergi hesabına girmez.",
		},
		tabs: {
			label: "Kalem bilgileri",
			detail: "Alt kalemler",
			rates: "Oranlar",
			calculation: "Vergi hesabı",
		},
	},
	btb: {
		tab: "BTB",
		heading: "Bağlayıcı Tarife Bilgileri",
		list: "BTB kayıtları",
		note: "Bağlayıcı tarife bilgisi, verildiği başvuru sahibini ve gümrük idaresini bağlar. Başka bir eşya için yol gösterici olarak okuyun.",
		validFrom: "Geçerlilik başlangıcı",
		rationale: "Gerekçe",
		firstHundred:
			"İlk 100 kayıt gösteriliyor; tümü için GTB sorgulama sayfasına bakın.",
		syncedAt: "Son güncelleme",
		sourcePrefix: "Kaynak: T.C. Ticaret Bakanlığı,",
		sourceLink: "BTB sorgulama",
		sourceHint: "Kaydı bulmak için BTB numarasını arama sayfasına yapıştırın.",
		unavailable:
			"Bağlayıcı tarife bilgileri şu anda yüklenemedi. Sayfayı yenileyin.",
	},
	search: {
		label: "Tarifede ara",
		placeholder: "Kod ya da eşya adı",
		submit: "Ara",
		heading: "Arama",
		prompt: "Aramak için bir kod ya da eşya adı yazın.",
		results: "sonuç",
		noResults: "Sonuç bulunamadı.",
		similar:
			"Aradığınız gibi bir sonuç bulunamadı; benzer sonuçlar gösteriliyor.",
		modal: {
			description: "Yazdıkça öneriler listelenir.",
			close: "Kapat",
			waiting: "Aranıyor…",
			suggestions: "Öneriler",
			recents: "Son Ziyaretler",
			all: "Tüm sonuçları göster",
			browse: "Tarife Ağacına göz atın",
			shortcut: "Ctrl K",
		},
		unavailable:
			"Arama şu anda kullanılamıyor. Bölümlerden gezinmeye devam edebilirsiniz.",
		resultList: "Sonuçlar",
		pagination: "Sayfalar",
		page: "Sayfa",
		previous: "Önceki",
		next: "Sonraki",
		levels: {
			section: "Bölüm",
			chapter: "Fasıl",
			heading: "Pozisyon",
			subheading: "Alt Pozisyon",
			gtip: "GTİP",
		},
	},
	notFound: {
		heading: "Sayfa bulunamadı",
		searchLabel: "Aradığınız kalemi arayın",
		homeLink: "Ana sayfaya dön",
	},
	error: {
		heading: "Bir hata oluştu",
		retry: "Yeniden dene",
	},
	calculator: {
		heading: "Vergi hesabı",
		group: "Menşe Grubu",
		cif: "CIF değeri (TL)",
		kdvRate: "KDV oranı",
		igvRate: "İGV oranı (%, isteğe bağlı)",
		submit: "Hesapla",
		notCalculable: "Bu GTİP için oranlar koşullu; hesap yapılamıyor.",
		result: "Hesap sonucu",
		/** Follows the edition's year. */
		calculatedWith: "Cetvel Sürümü ile hesaplandı.",
		line: "Kalem",
		rate: "Oran",
		amount: "Tutar",
		source: "Kaynak",
		sources: {
			data: "Veriden",
			selection: "Seçiminiz",
			input: "Girdiniz",
			computed: "Hesaplandı",
			excluded: "Hesaba dahil değil",
		},
		warnings: "Uyarılar",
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
