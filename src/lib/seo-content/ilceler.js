// Konya ilçe sayfaları (/konya/<slug>). Yeni ilçe eklemek için bu diziye kayıt eklemek yeterli;
// sayfa, site haritası ve hub otomatik güncellenir. Uydurma süre/mesafe/şube yazılmaz:
// atölye tektir (Karatay) ve yol tarifi Google Haritalar bağlantısıyla verilir.

export const DISTRICTS = [
  {
    slug: "karatay-oto-kilif",
    name: "Karatay",
    seoTitle: "Karatay Oto Kılıf ve Koltuk Döşeme | Fetih Caddesi Atölye",
    description:
      "Karatay'da araca özel oto kılıf ve koltuk döşeme: Hacıveyiszade, Fetih Caddesi'ndeki atölyemizde randevulu montaj. Aracınız için WhatsApp'tan teklif alın.",
    heading: "Karatay oto kılıf: atölyemiz ilçenizde",
    intro:
      "AKC Oto Kılıf'ın atölyesi Karatay'da, Hacıveyiszade Mahallesi'nde, Fetih Caddesi üzerindedir. Karatay'da oturuyor ya da çalışıyorsanız aracınızı kısa bir yolla getirip kılıf ve döşeme seçeneklerini numunelerin üzerinden yerinde görebilirsiniz.",
    sections: [
      {
        heading: "Atölyeye ulaşım",
        paragraphs: [
          "Atölye adresimiz Hacıveyiszade, Fetih Cd. No:145 D:B, 42030 Karatay/Konya. Karatay'ın içinden geliyorsanız çoğu zaman ana caddelerden Fetih Caddesi'ne bağlanmak yeterlidir; sokak sokak tarif yerine aşağıdaki yol tarifi bağlantısını kullanmanızı öneririz, çünkü trafik ve yol çalışmaları güzergâhı gün içinde değiştirebiliyor.",
          "Montaj randevuyla yapıldığı için gelmeden önce telefonla ya da WhatsApp'tan saat ayarlamanız beklemeden işe başlanmasını sağlar. Teklif için atölyeye gelmeniz gerekmez; aracın fotoğraflarını göndermeniz yeterlidir.",
        ],
      },
      {
        heading: "Karatay'da sık gördüğümüz ihtiyaçlar",
        paragraphs: [
          "Karatay, şehrin tarihi merkezini, ticaretin yoğun olduğu çarşı bölgelerini ve sanayi sitelerini bir arada barındırıyor. Bu yüzden atölyemize gelen araçların önemli bir kısmı işle iç içe: esnafın hafif ticari araçları, mal taşıyan panelvanlar, gün boyu yolcu alan taksiler. Bu araçlarda koltuk, şık görünmekten önce dayanıklı olmalı ve kolay temizlenmeli.",
          "Bir yandan da Karatay'ın yerleşik mahallelerinde aile araçları çoğunlukta. Çocuk koltuğu kullanılan, hafta sonu memleket yoluna çıkan binek araçlarda leke tutmayan, silinerek temizlenen yüzeyler ve arka koltuğun da kaplanması daha sık isteniyor.",
        ],
        list: [
          "Hafif ticari araçlarda sürücü koltuğu yanağı ve oturak ön kenarı için dayanıklı malzeme",
          "Taksilerde kolay temizlenen, kiri az gösteren renk kombinleri",
          "Aile araçlarında çocuk koltuğuyla uyumlu, silinebilir arka koltuk kaplaması",
          "Yıpranmış ya da yırtılmış koltuklarda kılıf yerine döşeme değerlendirmesi",
        ],
      },
      {
        heading: "Yakında olmanın avantajı",
        paragraphs: [
          "Atölyeye yakın olduğunuzda numuneleri araç başında karşılaştırmak kolaylaşır: deri görünümlü yüzey, kumaş + deri kombin, süet dokulu ve filo kumaşı seçeneklerini koltuğunuzun yanında görmek, ekranda bakmaktan çok daha net fikir verir. Montaj sonrası bir dikiş ya da gerginlik konusunda soru olursa aracı tekrar göstermek de kolaydır.",
        ],
      },
    ],
    faqs: [
      {
        q: "Karatay'da atölyeniz tam olarak nerede?",
        a: "Hacıveyiszade Mahallesi, Fetih Cd. No:145 D:B, 42030 Karatay/Konya. Sayfadaki yol tarifi bağlantısı sizi Google Haritalar'da doğrudan atölyeye yönlendirir.",
      },
      {
        q: "Randevusuz gelebilir miyim?",
        a: "Numunelere bakmak için uğrayabilirsiniz; ancak montaj randevuyla planlanır. Gelmeden önce aramanız ya da WhatsApp'tan yazmanız beklemeyi önler.",
      },
      {
        q: "Esnaf aracımı gün içinde getirebilir miyim?",
        a: "İşinizi en az aksatacak saati birlikte planlıyoruz. Uygulamanın ne kadar süreceği araca ve seçilen kapsama göre değiştiği için bu bilgi teklifle birlikte paylaşılır.",
      },
    ],
    relatedVehicles: ["fiat/doblo", "ford/transit-courier", "renault/symbol-taliant", "fiat/egea"],
    relatedGuides: ["taksi-servis-araci-koltuk-kilifi-secimi", "oto-koltuk-doseme-mi-kilif-mi"],
  },
  {
    slug: "selcuklu-oto-kilif",
    name: "Selçuklu",
    seoTitle: "Selçuklu Oto Kılıf | Araca Özel Koltuk Kılıfı, Konya",
    description:
      "Selçuklu'dan araca özel oto kılıf ve koltuk döşeme: fotoğrafla teklif, Karatay'daki atölyede randevulu montaj, aile ve SUV araçlarına uygun seçenekler.",
    heading: "Selçuklu'dan araca özel oto kılıf",
    intro:
      "Selçuklu, Konya'nın en kalabalık ve en hızlı büyüyen ilçelerinden biri; yeni sitelerin, üniversite çevresinin ve geniş ana arterlerin olduğu bir bölge. Selçuklu'da şubemiz yok, tek atölyemiz Karatay'da. Teklifi fotoğrafla uzaktan veriyor, montajı randevulu olarak atölyede yapıyoruz.",
    sections: [
      {
        heading: "Selçuklu'dan atölyeye nasıl gelinir?",
        paragraphs: [
          "Selçuklu'nun neresinde olduğunuza göre güzergâh değişiyor; kuzeydeki yeni yerleşim bölgelerinden gelmekle merkeze yakın mahallelerden gelmek aynı değil. Bu yüzden sabit bir tarif ya da süre vermiyoruz. Aşağıdaki yol tarifi bağlantısı, bulunduğunuz konumdan Karatay'daki atölyemize (Hacıveyiszade, Fetih Cd. No:145 D:B) en uygun yolu Google Haritalar üzerinden gösterir.",
          "Randevu saatini ayarlarken bulunduğunuz yeri söylerseniz, trafiğin yoğun olduğu saatlerden kaçınacak bir zaman birlikte seçilebilir. Aracı bırakıp işe gidecekseniz bunu da önceden konuşmak planlamayı kolaylaştırır.",
        ],
      },
      {
        heading: "Selçuklu'da öne çıkan araç ve kullanım tipleri",
        paragraphs: [
          "Selçuklu'daki site yaşamında aile araçları, SUV'lar ve günlük işe gidiş gelişte kullanılan binek araçlar ağırlıkta. Bu araçlarda kılıftan beklenti genellikle iki yönlü: orijinal döşemeyi korumak ve iç mekâna daha bakımlı, bütünlüklü bir görünüm kazandırmak. Çocuk koltuğu kullanılan araçlarda arka koltuğun da kaplanması, ISOFIX bağlantılarına erişimin korunması önemli.",
          "Üniversite çevresinde ilk aracını alan gençler ve öğrenci servisleri de sık karşılaştığımız profiller. İkinci el alınan araçlarda yıpranmış ya da lekeli koltuğu toparlamak için araca özel kılıf, döşemeye göre daha ekonomik bir başlangıç olabiliyor; hangisinin uygun olduğu koltuğun durumuna bakılarak söylenir.",
        ],
        list: [
          "SUV ve crossover araçlarda yan yanakları dolgun koltuklara uygun kalıp",
          "Aile araçlarında kumaş + deri kombin: yazın nefes alan orta bölüm, kolay silinen yanaklar",
          "İkinci el araçlarda lekeli ya da solmuş döşemeyi kapatan araca özel kılıf",
          "Servis araçlarında sıra koltuklar için dayanıklı filo kumaşı",
        ],
      },
      {
        heading: "Gelmeden önce netleşebilecekler",
        paragraphs: [
          "Selçuklu'dan geliyorsanız atölyeye birden fazla kez gelmemek için teklif aşamasını uzaktan tamamlamak mantıklı. Marka, model, yıl, donanım paketi ve koltuk fotoğraflarını gönderdiğinizde malzeme ve renk seçeneklerini önceden konuşabiliriz. Numuneyi yerinde görmek isterseniz montaj günü son kararı araç başında verebilirsiniz.",
        ],
      },
    ],
    faqs: [
      {
        q: "Selçuklu'da şubeniz var mı?",
        a: "Hayır, tek atölyemiz Karatay'dadır. Selçuklu'dan gelen müşterilerimize teklifi fotoğrafla uzaktan veriyor, montajı Karatay'daki atölyede randevuyla yapıyoruz.",
      },
      {
        q: "Yerinde (adreste) montaj yapıyor musunuz?",
        a: "Montaj, malzeme ve ekipmanın bulunduğu atölyede yapılır. Filo ve toplu işler için farklı bir planlama gerekiyorsa bunu ayrıca konuşabiliriz.",
      },
      {
        q: "SUV aracım için kılıf seçerken neye dikkat etmeliyim?",
        a: "SUV'larda koltuk yanakları genellikle daha dolgun ve koltuklar daha geniştir; bu yüzden universal kılıflar sık kayar. Araca özel kalıp ve model yılına uygun ölçü daha düzgün sonuç verir.",
      },
    ],
    relatedVehicles: ["toyota/c-hr", "hyundai/tucson", "dacia/duster", "peugeot/2008"],
    relatedGuides: ["araca-ozel-kilif-mi-hazir-kilif-mi", "deri-suni-deri-kumas-koltuk-kilifi-karsilastirma"],
  },
  {
    slug: "meram-oto-kilif",
    name: "Meram",
    seoTitle: "Meram Oto Kılıf ve Koltuk Döşeme | Araca Özel, Konya",
    description:
      "Meram'dan araca özel oto kılıf ve koltuk döşeme: fotoğrafla teklif, Karatay'daki atölyede randevulu montaj. Aile araçları ve uzun yol için uygun malzemeler.",
    heading: "Meram'dan oto kılıf ve koltuk döşeme",
    intro:
      "Meram, bağ evleri ve yeşil alanlarıyla bilinen, yerleşik mahallelerle yeni konut bölgelerinin bir arada olduğu bir ilçe. Meram'da şubemiz yok; araç bilgilerini uzaktan alıp teklif veriyor, montajı Karatay'daki atölyemizde randevuyla yapıyoruz.",
    sections: [
      {
        heading: "Meram'dan atölyemize ulaşım",
        paragraphs: [
          "Meram'ın merkeze yakın mahallelerinden gelmekle bağlar tarafından gelmek arasında güzergâh farkı var. Bu yüzden sabit bir süre yazmak yerine, bulunduğunuz yerden atölyemize (Hacıveyiszade, Fetih Cd. No:145 D:B, Karatay) giden yolu gösteren Google Haritalar bağlantısını veriyoruz.",
          "Randevu alırken gelmek istediğiniz günü ve saati söyleyin; aracı bırakıp beklemeyecekseniz teslim zamanını da birlikte belirleyelim. Teklif için önceden gelmeniz gerekmiyor.",
        ],
      },
      {
        heading: "Meram'da sık karşılaştığımız ihtiyaçlar",
        paragraphs: [
          "Meram'da aile araçları ve hafta sonu bağa, köye ya da şehir dışına çıkan araçlar sık görülüyor. Toprak yol, çamurlu ayakkabı, bahçeden dönen çocuklar ve evcil hayvanlar koltuğun en büyük düşmanı. Bu tip kullanımda silinerek temizlenen deri görünümlü yüzeyler ya da kiri az gösteren koyu renk kombinler pratik oluyor.",
          "Yerleşik mahallelerde uzun süre aynı aracı kullanan sürücüler de çok. Yıllar içinde sürücü koltuğunun yanağı aşınmış, süngeri çökmüş araçlarda yalnızca kılıf yeterli olmayabilir; koltuğun durumu değerlendirilip gerekirse döşeme önerilir.",
        ],
        list: [
          "Bağ ve şehir dışı kullanımı için kolay temizlenen yüzeyler",
          "Uzun süre kullanılan araçlarda aşınmış sürücü koltuğu için döşeme değerlendirmesi",
          "Evcil hayvan taşınan araçlarda arka koltuk için dayanıklı malzeme",
          "Uzun yolda terletmeyen kumaş + deri kombin seçenekleri",
        ],
      },
      {
        heading: "Doğru teklif için",
        paragraphs: [
          "Aracınızın marka, model ve yılını, varsa donanım paketini ve koltukların genel ile yakın fotoğraflarını gönderin. Yıpranmış bölgeler varsa onları ayrıca çekin; kılıf mı döşeme mi daha doğru, buna göre söyleriz. Fiyat, koltuk yapısına, seçilen malzemeye ve kapsama göre değiştiği için sabit liste yerine aracınıza özel teklif veriyoruz.",
        ],
      },
    ],
    faqs: [
      {
        q: "Meram'dan geliyorum, teklif için atölyeye gelmem gerekir mi?",
        a: "Gerekmez. Araç bilgisi ve koltuk fotoğraflarıyla WhatsApp'tan teklif verebiliyoruz. Montaj için Karatay'daki atölyemize randevuyla gelmeniz yeterli.",
      },
      {
        q: "Bağ ve köy yolunda kullanılan araç için hangi malzeme uygun?",
        a: "Toz ve çamura maruz kalan araçlarda silinerek temizlenen deri görünümlü yüzeyler ve koyu renk kombinler pratiktir. Kesin öneri, aracın kullanımına göre yapılır.",
      },
      {
        q: "Koltuğum çok eskidi, kılıf yine de olur mu?",
        a: "Süngeri ve iskeleti sağlam koltuklarda kılıf iyi sonuç verir. Sünger çökmüş ya da kaplama ciddi yırtılmışsa döşeme daha doğru olabilir; fotoğraflara bakarak yönlendiririz.",
      },
    ],
    relatedVehicles: ["toyota/corolla", "renault/clio", "dacia/sandero", "volkswagen/passat"],
    relatedGuides: ["koltuk-kilifi-temizligi-ve-bakimi", "koltuk-kilifi-fiyatlarini-ne-belirler"],
  },
];

export function getDistrict(slug) {
  return DISTRICTS.find((item) => item.slug === slug);
}
