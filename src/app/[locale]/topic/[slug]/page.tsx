import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, Locale, localeMeta, ogLocale } from "@/i18n/config";
import { absUrl, buildAlternates, SITE_URL } from "@/lib/site";
import { entityKeywordMeta } from "@/lib/seoKeywords";
import { findTopic, loadTopics, topicHref } from "@/lib/topics";
import { homeHref } from "@/lib/paths";
import { topicCopy } from "@/i18n/topicCopy";
import { CORE_LOCALES, isIndexableLocale } from "@/lib/localeTiers";

// /[locale]/topic/<slug> —— 主题实体档案页（2026-12-27 合规重构）。
// 旧实现为 23 语种全量预渲染，缺失译文的语种用中文兜底，导致 /ms /ur 等页面
// 与 /zh 中文页完全重复却声明 65 条 hreflang，违反 Google 多语言指南。
// 现改为：仅为「核心深度层且有该语种真实文章」生成主题页，文案全本地化，
// hreflang 只声明同样真实存在的主题页语种。
export const dynamic = "force-static";
export const dynamicParams = false;

function topicLocales(slug: string): Locale[] {
  const t = findTopic(slug);
  if (!t) return [];
  return (CORE_LOCALES as readonly Locale[]).filter(
    (l) => !!t.articles[l] && isIndexableLocale(l)
  );
}

export function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  for (const t of loadTopics()) {
    for (const l of topicLocales(t.slug)) params.push({ locale: l, slug: t.slug });
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const loc = locale as Locale;
  const t = findTopic(slug);
  const versions = topicLocales(slug);
  if (!t || !versions.includes(loc)) return {};
  const a = t.articles[loc];
  if (!a) return {};
  const c = topicCopy[loc];
  const title = `${a.title} · ${c.titleSuffix(versions.length)}`;
  const kw = entityKeywordMeta(loc, a.title, "topic");
  const desc = a.summary || kw.description;
  const alts = buildAlternates(
    loc,
    topicHref(loc, t.slug).replace(`/${loc}`, ""),
    versions
  );
  return {
    title,
    description: desc,
    keywords: kw.keywords,
    alternates: { canonical: alts.canonical, languages: alts.languages },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description: desc,
      url: alts.canonical,
      siteName: "starteday",
      locale: ogLocale[loc],
      type: "website",
      images: [{ url: "/brand/og-cover.png", width: 1200, height: 630, alt: "starteday" }],
    },
    twitter: { card: "summary_large_image", title, images: ["/brand/og-cover.png"] },
  };
}

export default async function TopicPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const loc = locale as Locale;
  const t = findTopic(slug);
  const versions = topicLocales(slug);
  if (!t || !versions.includes(loc)) notFound();

  const c = topicCopy[loc];
  const a = t.articles[loc]!;
  const canonical = absUrl(loc, `/topic/${t.slug}`);
  const day = t.publishedAt ? new Date(t.publishedAt).toISOString().slice(0, 10) : "—";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: `${a.title} · ${c.titleSuffix(versions.length)}`,
        description: a.summary,
        inLanguage: localeMeta[loc].hreflang,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${canonical}#entity` },
        hasPart: { "@id": `${canonical}#itemlist` },
      },
      {
        "@type": "Thing",
        "@id": `${canonical}#entity`,
        name: t.slug,
        description: a.summary,
        url: canonical,
        alternateName: versions.map((v) => t.articles[v]!.title),
        subjectOf: versions.map((v) => ({
          "@type": "CreativeWork",
          url: absUrl(v, `/article/${t.articles[v]!.id}`),
          name: t.articles[v]!.title,
          inLanguage: localeMeta[v].hreflang,
        })),
      },
      {
        "@type": "ItemList",
        "@id": `${canonical}#itemlist`,
        numberOfItems: versions.length,
        itemListElement: versions.map((v, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: absUrl(v, `/article/${t.articles[v]!.id}`),
          name: `[${v}] ${t.articles[v]!.title}`,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "starteday", item: absUrl(loc, "") },
          { "@type": "ListItem", position: 2, name: t.slug, item: canonical },
        ],
      },
    ],
  };

  return (
    <div className="container">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <article className="topic-page">
        <nav className="art-crumb" aria-label="Breadcrumb">
          <Link href={homeHref(loc)}>starteday</Link>
          <span aria-hidden="true"> / </span>
          <span>{t.slug}</span>
        </nav>

        <div className="tp-label">{c.label}</div>
        <h1>{a.title}</h1>
        <p className="tp-desc">{a.summary}</p>

        <section className="entity-card" aria-label={c.factsLabel}>
          <div className="ec-label">{c.factsLabel}</div>
          <dl className="cite-facts">
            <div><dt>{c.entitySlug}</dt><dd>{t.slug}</dd></div>
            <div><dt>{c.languageVersions}</dt><dd>{versions.length}</dd></div>
            <div><dt>{c.published}</dt><dd>{day}</dd></div>
            <div><dt>{c.section}</dt><dd>{t.category}</dd></div>
          </dl>
          <p className="ec-note">
            {c.note("__ABOUT__").split("__ABOUT__").map((seg, i, arr) => (
              <Fragment key={i}>
                {seg}
                {i < arr.length - 1 ? (
                  <Link href={`/${loc}/about`}>{loc === "zh" ? "关于与引用" : "About & citation"} ↗</Link>
                ) : null}
              </Fragment>
            ))}
            {t.sourceUrl ? (
              <> {c.original}<a href={t.sourceUrl} rel="nofollow noopener noreferrer citation" target="_blank">{t.sourceUrl} ↗</a></>
            ) : null}
          </p>
        </section>

        <section className="tp-versions" aria-label={c.languageVersions}>
          <h2>{c.versionsHeading(versions.length)}</h2>
          <ol className="tp-list">
            {versions.map((v) => (
              <li key={v}>
                <span className="tp-loc">{v}</span>
                <Link href={`/${v}/article/${t.articles[v]!.id}`} hrefLang={localeMeta[v].hreflang}>
                  {t.articles[v]!.title}
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <p className="cite-foot">{c.footer}</p>
      </article>
    </div>
  );
}
