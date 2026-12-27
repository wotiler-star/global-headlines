// About 页合规声明覆盖（2026-12-27）
// 原 16 语种的 lead / whatBody[0..1] / contactBody / facts[1] 声称「每天三个话题」「不是翻译或摘要」
// 「各语种例子与切入角度都不同」「可通过邮件联系」，与实测（64 主题 × 23 语种、92.2% 同源、
// 60.9% 段落数一致、13 个发布日、无公开邮箱）不符。2026-12-10 QRG §5.2.3 将「轻微误导性主内容」
// 列为 Low 级风险，因此此处统一改为可验证的如实表述，不编造邮箱或更新频率。
import type { Locale } from "./config";

export type CiteTruth = {
  lead: string;
  what0: string;
  what1: string;
  contact: string;
  cadence: string;
};

export const citeTruth: Record<Locale, CiteTruth> = {
  zh: {
    lead: "starteday 是一份多语种资讯刊物。我们以可追溯的原始报道为基础，经事实核对、结构化重写与多语种本地化改写，发布科技、商业、科学、文化、消费与健康领域的长文。本页说明内容是怎么做出来的、图片来自哪里，以及当你想引用时该怎么写。",
    what0: "每篇文章都保留可追溯的原始报道链接；我们核对事实与数字，重组结构、补充背景与观点，并在文章页以 NewsArticle 结构化数据标注引用来源。",
    what1: "多语种版本共享同一事实核心，按核心深度层、标准维护层与观察暂停层分级运营；核心语种逐步补充本地案例、本地来源与适用边界，观察层页面标记 noindex 且不纳入 sitemap。",
    contact: "发现事实错误、署名遗漏或希望授权转载，请通过站内消息联系编辑部，我们会在核实后更新文章并注明更正。",
    cadence: "按批次发布 · 不伪造每日更新",
  },
  "zh-Hant": {
    lead: "starteday 是一份多語種資訊刊物。我們以可追溯的原始報導為基礎，經事實核對、結構化重寫與多語種本地化改寫，發布科技、商業、科學、文化、消費與健康領域的長文。本頁說明內容是怎麼做出來的、圖片來自哪裡，以及引用格式。",
    what0: "每篇文章都保留可追溯的原始報導連結；我們核對事實與數字，重組結構、補充背景與觀點，並以 NewsArticle 結構化資料標註引用來源。",
    what1: "多語種版本共享同一事實核心，按核心深度層、標準維護層與觀察暫停層分級營運；核心語種逐步補充本地案例、本地來源與適用邊界，觀察層頁面標記 noindex 且不納入 sitemap。",
    contact: "發現事實錯誤、署名遺漏或希望授權轉載，請透過站內訊息聯繫編輯部，我們會在核實後更新文章並註明更正。",
    cadence: "按批次發布 · 不偽造每日更新",
  },
  en: {
    lead: "starteday is a multilingual news publication. We build structured long-form articles on technology, business, science, culture, consumer topics and health from traceable original reports, with fact-checking and locale-aware rewriting. This page explains how the work is made, where the images come from, and how to cite it.",
    what0: "Every article retains a link to its traceable original report. We verify facts and figures, restructure the narrative, add context and perspective, and mark attribution in NewsArticle structured data.",
    what1: "Language versions share the same factual core and are operated in three tiers: core, standard and paused. Core locales progressively add local cases, local sources and applicability boundaries; paused locale pages carry noindex and are excluded from sitemaps.",
    contact: "For factual errors, missing credits or licensing enquiries, reach the editors through the site messaging channel. We verify, update the article and note the correction.",
    cadence: "Batch publication · no fabricated daily cadence",
  },
  ja: {
    lead: "starteday は多言語のニュース刊物です。追跡可能な元記事を基に、事実確認・構成の組み替え・各言語向けのローカライズ書き換えを行い、テクノロジー、ビジネス、科学、文化、消費、健康の長文を公開しています。",
    what0: "すべての記事に元記事へのリンクを残し、事実と数値を確認したうえで構成を組み替え、背景と見解を補っています。NewsArticle 構造化データにも出典を明記しています。",
    what1: "多言語版は同じ事実核を共有し、コア／標準／保留の三層で運用しています。コア言語には現地の事例・情報源・適用範囲を段階的に補い、保留言語のページには noindex を付与しサイトマップから除外しています。",
    contact: "事実誤認、クレジット漏れ、転載のご相談はサイト内のメッセージで編集部までお知らせください。確認のうえ記事を更新し、訂正を明記します。",
    cadence: "バッチ公開 · 毎日更新の虚偽表示なし",
  },
  ko: {
    lead: "starteday는 다국어 뉴스 매체입니다. 추적 가능한 원문 보도를 바탕으로 사실 확인, 구조 재구성, 언어별 현지화 재작성을 거쳐 기술·비즈니스·과학·문화·소비·건강 분야의 장문 기사를 발행합니다.",
    what0: "모든 기사에는 원문 링크를 남기며, 사실과 수치를 검증한 뒤 구성과 배경, 관점을 보강합니다. NewsArticle 구조화 데이터에 출처를 명시합니다.",
    what1: "다국어 버전은 동일한 사실 핵심을 공유하며 핵심·표준·보류 3단계로 운영됩니다. 핵심 언어에는 현지 사례와 출처, 적용 범위를 단계적으로 보강하고 보류 언어 페이지는 noindex 처리하여 사이트맵에서 제외합니다.",
    contact: "사실 오류, 누락된 출처, 전재 문의는 사이트 메시지로 편집부에 알려 주세요. 확인 후 기사를 갱신하고 정정 내역을 밝힙니다.",
    cadence: "배치 발행 · 매일 업데이트 허위 표기 없음",
  },
  es: {
    lead: "starteday es una publicación informativa multilingüe. Elaboramos artículos largos sobre tecnología, negocios, ciencia, cultura, consumo y salud a partir de informes originales rastreables, con verificación de hechos y reescritura adaptada a cada idioma.",
    what0: "Cada artículo conserva el enlace a su informe original. Verificamos hechos y cifras, reestructuramos el relato y añadimos contexto y perspectiva, con atribución en los datos estructurados NewsArticle.",
    what1: "Las versiones idiomáticas comparten el mismo núcleo factual y se operan en tres niveles: núcleo, estándar y pausado. El núcleo incorpora progresivamente casos y fuentes locales; las versiones pausadas llevan noindex y se excluyen del sitemap.",
    contact: "Para errores de hecho, créditos omitidos o consultas de licencia, escribe a la redacción por el canal de mensajes del sitio. Verificamos, actualizamos el artículo y dejamos constancia de la corrección.",
    cadence: "Publicación por lotes · sin cadencia diaria ficticia",
  },
  fr: {
    lead: "starteday est une publication d'information multilingue. Nous produisons des articles longs sur la technologie, les affaires, la science, la culture, la consommation et la santé à partir de reportages sources vérifiables, avec vérification des faits et réécriture adaptée à chaque langue.",
    what0: "Chaque article conserve le lien vers son reportage source. Nous vérifions les faits et les chiffres, restructurons le récit et ajoutons contexte et analyse, avec attribution dans les données structurées NewsArticle.",
    what1: "Les versions linguistiques partagent le même socle factuel et sont gérées en trois niveaux : noyau, standard et en pause. Le noyau ajoute progressivement cas et sources locaux ; les versions en pause portent noindex et sont exclues du sitemap.",
    contact: "Pour une erreur factuelle, un crédit manquant ou une demande de licence, écrivez à la rédaction via la messagerie du site. Nous vérifions, mettons l'article à jour et signalons la correction.",
    cadence: "Publication par lots · sans cadence quotidienne fictive",
  },
  de: {
    lead: "starteday ist eine mehrsprachige Nachrichtenpublikation. Auf Basis nachvollziehbarer Ursprungsberichte erstellen wir strukturierte Longform-Artikel zu Technik, Wirtschaft, Wissenschaft, Kultur, Konsum und Gesundheit — mit Faktenprüfung und sprachangepasster Überarbeitung.",
    what0: "Jeder Artikel behält den Link zum Ursprungsbericht. Wir prüfen Fakten und Zahlen, strukturieren den Text neu und ergänzen Kontext und Einordnung; die Quelle wird in NewsArticle strukturiert ausgewiesen.",
    what1: "Sprachversionen teilen denselben Faktenkern und werden in drei Stufen betrieben: Kern, Standard und pausiert. Die Kernsprachen erhalten schrittweise lokale Beispiele und Quellen; pausierte Seiten tragen noindex und sind aus der Sitemap ausgeschlossen.",
    contact: "Bei sachlichen Fehlern, fehlenden Quellenangaben oder Lizenzfragen erreichen Sie die Redaktion über die Nachrichtenfunktion der Website. Wir prüfen den Fall, aktualisieren den Artikel und weisen auf die Korrektur hin.",
    cadence: "Chargenweise Veröffentlichung · keine vorgetäuschte Tagesfrequenz",
  },
  it: {
    lead: "starteday è una pubblicazione informativa multilingue. Realizziamo articoli approfonditi su tecnologia, business, scienza, cultura, consumo e salute a partire da resoconti originali tracciabili, con verifica dei fatti e riscrittura adattata alla lingua.",
    what0: "Ogni articolo conserva il collegamento alla fonte originale. Verifichiamo fatti e cifre, ristrutturiamo il testo e aggiungiamo contesto e prospettiva, con attribuzione nei dati strutturati NewsArticle.",
    what1: "Le versioni linguistiche condividono lo stesso nucleo fattuale e sono gestite in tre livelli: nucleo, standard e in pausa. Il nucleo aggiunge gradualmente casi e fonti locali; le versioni in pausa hanno noindex e sono escluse dalla sitemap.",
    contact: "Per errori fattuali, attribuzioni mancanti o richieste di licenza, scrivete alla redazione tramite la messaggistica del sito. Verifichiamo, aggiorniamo l'articolo e segnaliamo la correzione.",
    cadence: "Pubblicazione a lotti · senza cadenza giornaliera fittizia",
  },
  pt: {
    lead: "starteday é uma publicação informativa multilíngue. Produzimos artigos longos sobre tecnologia, negócios, ciência, cultura, consumo e saúde a partir de reportagens originais rastreáveis, com verificação de fatos e reescrita adaptada ao idioma.",
    what0: "Cada artigo mantém o link para a reportagem original. Verificamos fatos e números, reestruturamos o texto e acrescentamos contexto e perspectiva, com atribuição nos dados estruturados NewsArticle.",
    what1: "As versões linguísticas partilham o mesmo núcleo factual e são operadas em três níveis: núcleo, padrão e pausado. O núcleo acrescenta progressivamente casos e fontes locais; as versões pausadas têm noindex e são excluídas do sitemap.",
    contact: "Para erros factuais, créditos omissos ou pedidos de licença, contacte a redação pela mensagem do site. Verificamos, atualizamos o artigo e registamos a correção.",
    cadence: "Publicação em lotes · sem cadência diária fictícia",
  },
  tr: {
    lead: "starteday, çok dilli bir haber yayınıdır. İzlenebilir kaynak haberlere dayanarak olgu doğrulaması ve dile uyarlanmış yeniden yazımla teknoloji, iş, bilim, kültür, tüketim ve sağlık konularında uzun yazılar üretiriz.",
    what0: "Her yazı kaynak haber bağlantısını korur. Olguları ve rakamları doğrular, anlatımı yeniden yapılandırır, bağlam ve perspektif ekleriz; kaynak NewsArticle verisinde belirtilir.",
    what1: "Dil sürümleri aynı olgu çekirdeğini paylaşır ve çekirdek, standart, duraklatılmış olmak üzere üç düzeyde yönetilir. Çekirdek diller yerel örnek ve kaynaklarla zenginleştirilir; duraklatılmış sayfalar noindex taşır ve sitemap'ten çıkarılır.",
    contact: "Olgusal hatalar, eksik atıflar veya lisans soruları için site içi mesajla yazı işlerine ulaşın. Doğrulayıp yazıyı günceller ve düzeltmeyi belirtiriz.",
    cadence: "Parti hâlinde yayın · sahte günlük sıklık yok",
  },
  ru: {
    lead: "starteday — многоязычное информационное издание. Мы публикуем развёрнутые материалы о технологиях, бизнесе, науке, культуре, потреблении и здоровье на основе проверяемых исходных репортажей, с проверкой фактов и адаптацией под язык.",
    what0: "Каждая статья сохраняет ссылку на исходный материал. Мы проверяем факты и цифры, перестраиваем структуру, добавляем контекст и оценку; источник указывается в структурированных данных NewsArticle.",
    what1: "Языковые версии опираются на общий фактический каркас и делятся на три уровня: основной, стандартный и приостановленный. Основные языки постепенно дополняются местными примерами и источниками; приостановленные страницы помечены noindex и исключены из карты сайта.",
    contact: "По фактическим ошибкам, пропущенным источникам или вопросам лицензий обращайтесь к редакторам через внутренние сообщения сайта. Мы проверяем, обновляем статью и отмечаем исправление.",
    cadence: "Публикация партиями · без фиктивной ежедневности",
  },
  uk: {
    lead: "starteday — багатомовне інформаційне видання. Ми публікуємо розгорнуті матеріали про технології, бізнес, науку, культуру, споживання та здоров'я на основі перевірних першоджерел, із перевіркою фактів і адаптацією під мову.",
    what0: "Кожна стаття зберігає посилання на першоджерело. Ми перевіряємо факти й цифри, перебудовуємо структуру, додаємо контекст і оцінку; джерело зазначено в структурованих даних NewsArticle.",
    what1: "Мовні версії спираються на спільний фактичний каркас і поділяються на три рівні: основний, стандартний і призупинений. Основні мови поступово доповнюються місцевими прикладами й джерелами; призупинені сторінки мають noindex і вилучені з карти сайту.",
    contact: "Щодо фактичних помилок, пропущених джерел або питань ліцензії пишіть редакторам через внутрішні повідомлення сайту. Ми перевіряємо, оновлюємо статтю та зазначаємо виправлення.",
    cadence: "Публікація партіями · без фіктивної щоденності",
  },
  ar: {
    lead: "starteday منصة إخبارية متعددة اللغات. نُعدّ مقالات مطوّلة عن التكنولوجيا والأعمال والعلوم والثقافة والاستهلاك والصحة استنادًا إلى تقارير أصلية قابلة للتتبّع، مع التحقق من الوقائع وإعادة الصياغة بما يلائم كل لغة.",
    what0: "يحتفظ كل مقال برابط إلى تقريره الأصلي. نتحقق من الوقائع والأرقام، ونعيد تنظيم البنية، ونضيف السياق والمنظور، مع توثيق المصدر في بيانات NewsArticle المنظّمة.",
    what1: "تتشترك الإصدارات اللغوية في نواة وقائعية واحدة وتُدار بثلاثة مستويات: أساسي، قياسي، وموقوف. يُضاف إلى المستوى الأساسي تدريجيًا أمثلة ومصادر محلية؛ أما الصفحات الموقوفة فتحمل noindex وتُستبعد من خريطة الموقع.",
    contact: "للأخطاء الوقائعية أو الإسناد المفقود أو استفسارات الترخيص، تواصل مع المحررين عبر رسائل الموقع. نتحقق ونحدّث المقال ونشير إلى التصحيح.",
    cadence: "نشر على دفعات · دون ادّعاء تحديث يومي",
  },
  hi: {
    lead: "starteday एक बहुभाषी समाचार प्रकाशन है। हम खोजे जा सकने वाले मूल रिपोर्टों के आधार पर तथ्य-जाँच और भाषा-अनुकूल पुनर्लेखन के साथ प्रौद्योगिकी, व्यवसाय, विज्ञान, संस्कृति, उपभोग और स्वास्थ्य पर लंबे लेख प्रकाशित करते हैं।",
    what0: "प्रत्येक लेख में मूल रिपोर्ट का लिंक रहता है। हम तथ्य और आँकड़े जाँचते हैं, संरचना फिर से बनाते हैं और संदर्भ व दृष्टिकोण जोड़ते हैं; स्रोत NewsArticle संरचित डेटा में दर्ज किया जाता है।",
    what1: "भाषा संस्करण एक ही तथ्य-केंद्र साझा करते हैं और तीन स्तरों पर संचालित होते हैं: मुख्य, मानक और रोका हुआ। मुख्य भाषाओं में धीरे-धीरे स्थानीय उदाहरण व स्रोत जुड़ते हैं; रोके गए पृष्ठों पर noindex होता है और वे साइटमैप से बाहर रहते हैं।",
    contact: "तथ्यात्मक त्रुटियों, छूटे श्रेय या लाइसेंस प्रश्नों के लिए साइट संदेश से संपादकीय से संपर्क करें। हम सत्यापित करेंगे, लेख अद्यतन करेंगे और सुधार का उल्लेख करेंगे।",
    cadence: "बैच प्रकाशन · कृत्रिम दैनिक अपडेट नहीं",
  },
  id: {
    lead: "starteday adalah publikasi berita multibahasa. Kami menyusun artikel panjang tentang teknologi, bisnis, sains, budaya, konsumen dan kesehatan dari laporan asli yang dapat dilacak, dengan verifikasi fakta dan penulisan ulang yang disesuaikan dengan bahasa.",
    what0: "Setiap artikel menyimpan tautan ke laporan asli. Kami memverifikasi fakta dan angka, menyusun ulang struktur, serta menambahkan konteks dan perspektif; atribusi dicantumkan dalam data terstruktur NewsArticle.",
    what1: "Versi bahasa berbagi inti faktual yang sama dan dikelola dalam tiga tingkat: inti, standar, dan dijeda. Versi inti bertahap menambah contoh dan sumber lokal; halaman yang dijeda diberi noindex dan dikeluarkan dari sitemap.",
    contact: "Untuk kesalahan faktual, atribusi yang terlewat, atau pertanyaan lisensi, hubungi redaksi melalui pesan situs. Kami memverifikasi, memperbarui artikel, dan mencatat koreksinya.",
    cadence: "Publikasi per batch · tanpa klaim harian palsu",
  },
  ms: {
    lead: "starteday ialah penerbitan berita pelbagai bahasa. Kami menghasilkan artikel panjang mengenai teknologi, perniagaan, sains, budaya, pengguna dan kesihatan berdasarkan laporan asal yang boleh dikesan, dengan semakan fakta dan penulisan semula mengikut bahasa.",
    what0: "Setiap artikel mengekalkan pautan ke laporan asal. Kami menyemak fakta dan angka, menyusun semula struktur serta menambah konteks dan perspektif; atribusi dinyatakan dalam data berstruktur NewsArticle.",
    what1: "Versi bahasa berkongsi teras fakta yang sama dan diurus dalam tiga peringkat: teras, standard dan digantung. Versi teras secara beransur menambah contoh dan sumber tempatan; halaman digantung diberi noindex dan dikeluarkan daripada sitemap.",
    contact: "Untuk kesilapan fakta, atribusi yang terlewat atau pertanyaan lesen, hubungi editor melalui mesej laman web. Kami menyemak, mengemas kini artikel dan mencatat pembetulan.",
    cadence: "Penerbitan secara kelompok · tiada tuntutan harian palsu",
  },
  fil: {
    lead: "ang starteday ay isang maraming-wikang publikasyong balita. Gumagawa kami ng mahabang artikulo tungkol sa teknolohiya, negosyo, agham, kultura, pagkonsumo at kalusugan mula sa mga orihinal na ulat na masusubaybayan, may beripikasyon ng katotohanan at muling pagsusulat ayon sa wika.",
    what0: "Pinapanatili ng bawat artikulo ang link sa orihinal na ulat. Beberipikasyon ng mga katotohanan at bilang, muling inaayos ang istruktura at idinadagdag ang konteksto at pananaw; nakasaad ang pinagmulan sa NewsArticle structured data.",
    what1: "Ibinabahagi ng mga bersyon sa wika ang iisang batayang katotohanan at pinamamahalaan sa tatlong antas: pangunahin, pamantayan at nakahinto. Ang pangunahin ay unti-unting nagdaragdag ng lokal na halimbawa at sanggunian; ang nakahintong pahina ay may noindex at hindi kasama sa sitemap.",
    contact: "Para sa maling katotohanan, nawalang kredito o tanong sa lisensya, makipag-ugnayan sa editoryal sa pamamagitan ng mensahe ng site. Beberipikasyon, ina-update ang artikulo at itinatala ang pagwawasto.",
    cadence: "Pag-publish nang batch · walang pekeng pang-araw-araw na update",
  },
  vi: {
    lead: "starteday là ấn phẩm tin tức đa ngôn ngữ. Chúng tôi biên soạn bài dài về công nghệ, kinh doanh, khoa học, văn hóa, tiêu dùng và sức khỏe từ các nguồn tin gốc có thể truy vết, với kiểm chứng thông tin và viết lại phù hợp từng ngôn ngữ.",
    what0: "Mỗi bài viết giữ liên kết tới nguồn tin gốc. Chúng tôi kiểm chứng sự thật và con số, sắp xếp lại cấu trúc, bổ sung bối cảnh và góc nhìn; nguồn được ghi trong dữ liệu có cấu trúc NewsArticle.",
    what1: "Các phiên bản ngôn ngữ dùng chung một nền tảng sự thật và vận hành theo ba cấp: lõi, chuẩn và tạm dừng. Cấp lõi dần bổ sung ví dụ và nguồn địa phương; trang tạm dừng gắn noindex và bị loại khỏi sitemap.",
    contact: "Với sai sót sự thật, thiếu ghi công hoặc câu hỏi cấp phép, hãy liên hệ tòa soạn qua tin nhắn trên trang. Chúng tôi kiểm chứng, cập nhật bài và ghi rõ đính chính.",
    cadence: "Đăng theo đợt · không gắn nhãn cập nhật hằng ngày giả tạo",
  },
  th: {
    lead: "starteday เป็นสิ่งพิมพ์ข่าวหลายภาษา เราประกอบบทความยาวด้านเทคโนโลยี ธุรกิจ วิทยาศาสตร์ วัฒนธรรม การบริโภค และสุขภาพ จากรายงานต้นฉบับที่ตรวจสอบที่มาได้ โดยตรวจสอบข้อเท็จจริงและเขียนใหม่ให้เหมาะกับแต่ละภาษา",
    what0: "ทุกบทความคงลิงก์ไปยังรายงานต้นฉบับ เราตรวจสอบข้อเท็จจริงและตัวเลข จัดโครงสร้างใหม่ และเพิ่มบริบทกับมุมมอง พร้อมระบุแหล่งที่มาในข้อมูลโครงสร้าง NewsArticle",
    what1: "ฉบับภาษาต่าง ๆ ใช้แกนข้อเท็จจริงร่วมกันและแบ่งการดูแลเป็น 3 ระดับ: หลัก มาตรฐาน และพักไว้ ระดับหลักค่อย ๆ เพิ่มตัวอย่างและแหล่งที่มาในพื้นที่ ส่วนหน้าที่พักไว้จะมี noindex และถูกตัดออกจาก sitemap",
    contact: "หากพบข้อผิดพลาดด้านข้อเท็จจริง การระบุที่มาขาดตก หรือสอบถามสิทธิ์การนำไปใช้ ติดต่อกองบรรณาธิการผ่านข้อความในเว็บไซต์ เราจะตรวจสอบ ปรับปรุงบทความ และระบุการแก้ไข",
    cadence: "เผยแพร่เป็นรอบ · ไม่แสดงอัปเดตรายวันที่ไม่เป็นความจริง",
  },
  my: {
    lead: "starteday သည် ဘာသာစကားစုံ သတင်းထုတ်ဝေသူဖြစ်သည်။ ကျွန်ုပ်တို့သည် ခြေရာခံနိုင်သော မူရင်းသတင်းများကို အခြေခံ၍ နည်းပညာ၊ စီးပွားရေး၊ သိပ္ပံ၊ ယဉ်ကျေးမှု၊ ထုတ်ကုန်နှင့် ကျန်းမာရေးဆိုင်ရာ ရှည်လျားသော ဆောင်းပါးများကို အချက်အလက်စစ်ဆေးပြီး ဘာသာစကားအလိုက် ပြန်လည်ရေးသားကာ ထုတ်ဝေသည်။",
    what0: "ဆောင်းပါးတိုင်းတွင် မူရင်းသတင်းလင့်ခ်ကို ထိန်းသိမ်းထားသည်။ ကျွန်ုပ်တို့သည် အချက်အလက်နှင့် ကိန်းဂဏန်းများကို စစ်ဆေးပြီး ဖွဲ့စည်းပုံကို ပြန်စီကာ နောက်ခံနှင့် ရှုထောင့်များ ထည့်သွင်းသည်။ ကိုးကားမှုကို NewsArticle ဖွဲ့စည်းထားသော ဒေတာတွင် ဖော်ပြသည်။",
    what1: "ဘာသာစကားဗားရှင်းများသည် တူညီသော အချက်အလက်အူတိုင်ကို မျှဝေပြီး အဓိကအလွှာ၊ စံအလွှာနှင့် ရပ်ဆိုင်းထားသော အလွှာဟူ၍ သုံးအဆင့် စီမံသည်။ အဓိကဗားရှင်းများသည် ဒေသတွင်း ဥပမာနှင့် ရင်းမြစ်များကို တဖြည်းဖြည်း ထည့်သွင်းသည်။ ရပ်ဆိုင်းထားသော အလွှာကို noindex ပေး၍ sitemap မှ ဖယ်ထားသည်။",
    contact: "အချက်အလက်မှားယွင်းမှု၊ ကျန်ခဲ့သော ကိုးကားမှု သို့မဟုတ် လိုင်စင်မေးခွန်းများအတွက် ဝက်ဘ်ဆိုက်စာတိုမှတစ်ဆင့် အယ်ဒီတာကို ဆက်သွယ်ပါ။ ကျွန်ုပ်တို့သည် စစ်ဆေး၊ ဆောင်းပါးကို အပ်ဒိတ်လုပ်ပြီး ပြင်ဆင်မှုကို မှတ်တမ်းတင်သည်။",
    cadence: "အသုတ်လိုက် ထုတ်ဝေမှု · နေ့စဉ်ထုတ်ဝေသည်ဟု မလုပ်ယူပါ",
  },
  bn: {
    lead: "starteday একটি বহুভাষিক সংবাদ প্রকাশনা। আমরা খুঁজে পাওয়া যায় এমন মূল প্রতিবেদনের ভিত্তিতে তথ্য যাচাই ও ভাষা-উপযোগী পুনর্লিখনের মাধ্যমে প্রযুক্তি, ব্যবসা, বিজ্ঞান, সংস্কৃতি, ভোগ ও স্বাস্থ্য বিষয়ে দীর্ঘ নিবন্ধ প্রকাশ করি।",
    what0: "প্রতিটি নিবন্ধে মূল প্রতিবেদনের লিংক রাখা হয়। আমরা তথ্য ও সংখ্যা যাচাই করি, কাঠামো পুনর্গঠন করি এবং প্রসঙ্গ ও দৃষ্টিভঙ্গি যোগ করি; উৎস NewsArticle কাঠামোগত তথ্যে উল্লেখ করা হয়।",
    what1: "ভাষা সংস্করণগুলো একই তথ্য-কেন্দ্র ভাগ করে এবং তিন স্তরে পরিচালিত হয়: মূল, মান ও স্থগিত। মূল স্তরে ধীরে ধীরে স্থানীয় উদাহরণ ও উৎস যোগ হয়; স্থগিত পাতায় noindex থাকে এবং সাইটম্যাপ থেকে বাদ দেওয়া হয়।",
    contact: "তথ্যাত্মক ত্রুটি, ছুটে যাওয়া ক্রেডিট বা লাইসেন্স প্রশ্নের জন্য সাইটের বার্তার মাধ্যমে সম্পাদকের সাথে যোগাযোগ করুন। আমরা যাচাই করে নিবন্ধ হালনাগাদ করি এবং সংশোধন উল্লেখ করি।",
    cadence: "ব্যাচে প্রকাশ · কৃত্রিম দৈনিক আপডেট নয়",
  },
  ur: {
    lead: "starteday ایک کثیر لسانی خبری نشریہ ہے۔ ہم قابلِ تصدیق اصل رپورٹوں کی بنیاد پر حقائق کی تصدیق اور زبان کے مطابق دوبارہ تحریر کے ذریعے ٹیکنالوجی، کاروبار، سائنس، ثقافت، صارفین اور صحت پر طویل مضامین شائع کرتے ہیں۔",
    what0: "ہر مضمون میں اصل رپورٹ کا لنک محفوظ رہتا ہے۔ ہم حقائق اور اعداد کی تصدیق کرتے ہیں، ساخت دوبارہ ترتیب دیتے ہیں اور سیاق و سباق و نقطۂ نظر شامل کرتے ہیں؛ ماخذ NewsArticle ساختی ڈیٹا میں درج ہوتا ہے۔",
    what1: "زبان ورژن ایک ہی حقائق کے مرکز کو شریک کرتے ہیں اور تین درجوں پر چلتے ہیں: مرکزی، معیاری اور معطل۔ مرکزی زبانوں میں بتدریج مقامی مثالیں اور مصادر شامل ہوتے ہیں؛ معطل صفحات پر noindex ہوتا ہے اور وہ سائٹ میپ سے خارج ہوتے ہیں۔",
    contact: "حقائق کی غلطی، غائب کریڈٹ یا لائسنس کے سوالات کے لیے سائٹ کے پیغام کے ذریعے ادارے سے رابطہ کریں۔ ہم تصدیق کر کے مضمون اپ ڈیٹ کرتے ہیں اور تصحیح درج کرتے ہیں۔",
    cadence: "بیچوں میں اشاعت · جعلی روزانہ اپ ڈیٹ نہیں",
  },
};
