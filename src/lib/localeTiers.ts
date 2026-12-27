// 语种分层（2026-12-27 Google 算法合规治理）
//
// 背景：原 23 语种全量铺开 64 个同源主题，形成 92.2% 同源引用、60.9% 段落数一致的
// 翻译等价页面，触发 2026-12 垃圾内容更新与 Scaled content abuse 风险。
// 本文件是「哪些语种参与 Google 索引 / sitemap / hreflang / 机器可读清单」的单一真相源。
//
// - 核心深度层：保留索引，补本地增量后重点运营
// - 标准维护层：保留已发布稿的索引，暂停新批次全量跟发
// - 观察暂停层：页面可访问（用户与语言切换器不受影响），但 noindex + 移出 sitemap/hreflang；
//   待补齐本地化 UI 与本地增量后，逐语种从此表移回标准层即可恢复索引。
import type { Locale } from "@/i18n/config";

export const CORE_LOCALES = ["zh", "zh-Hant", "en", "ja", "ko", "es", "fr", "de"] as const;
export const STANDARD_LOCALES = ["it", "pt", "tr", "ru", "uk", "ar", "hi", "id"] as const;
export const PAUSED_LOCALES = ["ms", "fil", "vi", "th", "my", "bn", "ur"] as const;

export const INDEXABLE_LOCALES: readonly Locale[] = [...CORE_LOCALES, ...STANDARD_LOCALES];

const PAUSED_SET = new Set<string>(PAUSED_LOCALES);

export function isIndexableLocale(locale: string): boolean {
  return !PAUSED_SET.has(locale);
}

/** 过滤出当前应参与索引/hreflang 的语种版本映射。 */
export function filterIndexableVersions(versions: Map<Locale, string>): Map<Locale, string> {
  const out = new Map<Locale, string>();
  for (const [l, id] of versions) {
    if (isIndexableLocale(l)) out.set(l, id);
  }
  return out;
}
