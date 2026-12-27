// 标签聚合页可见说明的本地化（2026-12-27 合规修复）。
// 原实现为 23 语种共用中文模板，非中文标签页出现整段中文可见正文。
import type { Locale } from "./config";

type TagDesc = (tag: string, n: number, first: string, latest: string, sections: number) => string;

export const tagDescCopy: Record<Locale, TagDesc> = {
  zh: (tag, n, first, latest, s) => `${tag}：starteday 共 ${n} 篇原创报道，首次 ${first}，最新 ${latest}，涉及 ${s} 个栏目。`,
  "zh-Hant": (tag, n, first, latest, s) => `${tag}：starteday 共 ${n} 篇原創報導，首次 ${first}，最新 ${latest}，涉及 ${s} 個欄目。`,
  en: (tag, n, first, latest, s) => `${tag}: ${n} original starteday reports, first ${first}, latest ${latest}, across ${s} sections.`,
  ja: (tag, n, first, latest, s) => `${tag}：starteday のオリジナル記事 ${n} 本、初回 ${first}、最新 ${latest}、${s} セクションにわたる。`,
  ko: (tag, n, first, latest, s) => `${tag}: starteday 자체 보도 ${n}건, 최초 ${first}, 최신 ${latest}, ${s}개 섹션.`,
  es: (tag, n, first, latest, s) => `${tag}: ${n} reportajes originales de starteday, primero ${first}, último ${latest}, en ${s} secciones.`,
  fr: (tag, n, first, latest, s) => `${tag} : ${n} articles originaux de starteday, premier ${first}, dernier ${latest}, dans ${s} rubriques.`,
  de: (tag, n, first, latest, s) => `${tag}: ${n} Originalbeiträge von starteday, erster ${first}, neuester ${latest}, in ${s} Ressorts.`,
  it: (tag, n, first, latest, s) => `${tag}: ${n} articoli originali di starteday, primo ${first}, ultimo ${latest}, in ${s} sezioni.`,
  pt: (tag, n, first, latest, s) => `${tag}: ${n} reportagens originais da starteday, primeira ${first}, última ${latest}, em ${s} seções.`,
  tr: (tag, n, first, latest, s) => `${tag}: starteday'in ${n} özgün haberi, ilk ${first}, son ${latest}, ${s} bölümde.`,
  ru: (tag, n, first, latest, s) => `${tag}: ${n} оригинальных материалов starteday, первый ${first}, последний ${latest}, в ${s} разделах.`,
  uk: (tag, n, first, latest, s) => `${tag}: ${n} оригінальних матеріалів starteday, перший ${first}, останній ${latest}, у ${s} рубриках.`,
  ar: (tag, n, first, latest, s) => `${tag}: ${n} تقريراً أصلياً من starteday، الأول ${first}، الأحدث ${latest}، ضمن ${s} أقسام.`,
  hi: (tag, n, first, latest, s) => `${tag}: starteday की ${n} मूल रिपोर्टें, पहली ${first}, नवीनतम ${latest}, ${s} अनुभागों में।`,
  id: (tag, n, first, latest, s) => `${tag}: ${n} laporan orisinal starteday, pertama ${first}, terbaru ${latest}, di ${s} kategori.`,
  ms: (tag, n, first, latest, s) => `${tag}: ${n} laporan asal starteday, pertama ${first}, terkini ${latest}, dalam ${s} bahagian.`,
  fil: (tag, n, first, latest, s) => `${tag}: ${n} orihinal na ulat ng starteday, una ${first}, pinakabago ${latest}, sa ${s} kategorya.`,
  vi: (tag, n, first, latest, s) => `${tag}: ${n} bài báo gốc của starteday, đầu tiên ${first}, mới nhất ${latest}, trong ${s} chuyên mục.`,
  th: (tag, n, first, latest, s) => `${tag}: รายงานต้นฉบับของ starteday ${n} ชิ้น เริ่ม ${first} ล่าสุด ${latest} ครอบคลุม ${s} หมวด.`,
  my: (tag, n, first, latest, s) => `${tag}: starteday ၏ မူရင်းသတင်း ${n} ပုဒ်၊ ပထမ ${first}၊ နောက်ဆုံး ${latest}၊ ကဏ္ဍ ${s} ခု။`,
  bn: (tag, n, first, latest, s) => `${tag}: starteday-এর ${n}টি মূল প্রতিবেদন, প্রথম ${first}, সর্বশেষ ${latest}, ${s} বিভাগে।`,
  ur: (tag, n, first, latest, s) => `${tag}: starteday کی ${n} اصل رپورٹس، پہلی ${first}، تازہ ترین ${latest}، ${s} اقسام میں۔`,
};
