import { locales, localeMeta, ogLocale, Locale, isLocale } from "@/i18n/config";
import { notFound } from "next/navigation";
import { getDict } from "@/i18n/dictionaries";
import { absUrl, SITE_URL } from "@/lib/site";
import { SITE_KEYWORDS } from "@/lib/seoKeywords";
import { isIndexableLocale } from "@/lib/localeTiers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BottomNav from "@/components/BottomNav";
import BackToTop from "@/components/BackToTop";
import GeoLocaleGuard from "@/components/GeoLocaleGuard";
import PwaRegister from "@/components/PwaRegister";
import GoogleTagManager from "@/components/GoogleTagManager";
import VideoModalProvider from "@/components/VideoModal";
import { AuthProvider } from "@/lib/auth-client";
import { Suspense } from "react";
import "@/app/globals.css";
import type { Metadata, Viewport } from "next";

// 浏览器地址栏 / PWA 标题栏染成品牌橙，与 manifest.theme_color 一致。
export const viewport: Viewport = {
  themeColor: "#ea5f22",
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  // 未知路径（/ads.txt 等）被 [locale] 段误当语种，localeMeta[loc] 为 undefined → 500。
  // 返回空 metadata + 组件体 notFound()，统一输出规范 404。
  if (!isLocale(locale)) return {};
  const loc = locale as Locale;
  const d = getDict(loc);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: d.homeTitle, template: `%s · ${d.siteName}` },
    description: d.homeDesc,
    keywords: SITE_KEYWORDS[loc],
    // 观察暂停层全站 noindex（页面仍可正常访问，语言切换器不受影响）。
    robots: {
      index: isIndexableLocale(loc),
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    manifest: "/manifest.webmanifest",
    // 站点所有权验证：Google 已固定；Bing / 百度 / Yandex 由环境变量注入，
    // 拿到各站长平台的验证码后只需在 docker compose 环境里加变量，无需改代码。
    verification: {
      google: "88gJuwAfrMYN7Dj6ClSV7FmUB7M67d543Nb6ejwyB9c",
      other: {
        // AdSense 站点所有权验证（与页面内的 adsbygoogle 脚本互为兜底，
        // 任一方式被 Google 抓到即可完成审核；两者都保留最稳）
        "google-adsense-account": "ca-pub-1157338779962312",
        // Bing 验证码必须是「编译期可见」的值：文章页等 SSG 页面在 build 时
        // 就把 metadata 固化进 HTML，而 docker-compose 的 environment 只在运行时
        // 生效，所以只读 process.env 会让所有预渲染页丢掉这条 meta。
        // 验证码本身是公开静态 token（与 Google 的同等性质），这里写死默认值，
        // 仍保留环境变量覆盖能力（换站点/换账号时无需改代码）。
        "msvalidate.01": process.env.BING_SITE_VERIFICATION || "9A1751BD4237EA0AD18DE5A5334420F9",
        ...(process.env.BAIDU_SITE_VERIFICATION ? { "baidu-site-verification": process.env.BAIDU_SITE_VERIFICATION } : {}),
        ...(process.env.YANDEX_SITE_VERIFICATION ? { "yandex-verification": process.env.YANDEX_SITE_VERIFICATION } : {}),
      },
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    // cov65：hreflang 一律由各页面按自身真实路径声明（buildAlternates(loc, path)）。
    // layout 无法感知子路由，若在此注入 buildAlternates(loc, "")，Next 会把「指向各语种
    // 首页」的 68 个变体浅合并进页面 metadata（page 不能清除父级 languages），
    // 使 /tag/<slug> 这类无跨语种对应版本的页面带上错误 hreflang。
    // 这里只保留 canonical 兜底；page 级同名键会覆盖它。
    alternates: { canonical: absUrl(loc, "") },
    openGraph: {
      siteName: d.siteName,
      locale: ogLocale[loc],
      alternateLocale: locales.filter((l) => l !== loc).map((l) => ogLocale[l]),
      type: "website",
      images: [
        {
          url: `${SITE_URL}/brand/og-cover.png`,
          width: 1200,
          height: 630,
          alt: "starteday · 开启每一天",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      images: [`${SITE_URL}/brand/og-cover.png`],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const loc = locale as Locale;
  const meta = localeMeta[loc];
  const d = getDict(loc);
  // suppressHydrationWarning: 内联脚本在 hydrate 前于 <html> 上写入 data-theme，
  // 服务端 HTML 无该属性，客户端有，属 React 19 已知的可容忍顶层属性差异。
  // 不加此标记会偶发触发 #418（args=[HTML,""]）。
  return (
    <html lang={meta.hreflang} dir={meta.dir} suppressHydrationWarning>
      <body>
        {/* GTM 容器：body 顶部最先加载，捕获全站页面浏览与事件 */}
        <GoogleTagManager />
        {/* Google AdSense —— 官方代码逐字还原：async + crossorigin="anonymous"。
            用原生 script 而非 next/script：afterInteractive 只在客户端注入，
            查看源代码/爬虫抓取时看不到真实标签，会影响 AdSense 站点审核。
            React 19 会把带 async 的 script 提升到 <head>，与官方「粘贴到 <head>」一致。 */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1157338779962312"
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": `${SITE_URL}/#website`,
                  url: absUrl(loc, ""),
                  name: d.siteName,
                  description: d.homeDesc,
                  inLanguage: meta.hreflang,
                  publisher: { "@id": `${SITE_URL}/#organization` },
                  potentialAction: {
                    "@type": "SearchAction",
                    target: {
                      "@type": "EntryPoint",
                      // cov57：真实搜索落地页是 /search?q=（SearchBox form action 指向它），
                      // 之前错写成 /?q=（首页不渲染搜索结果）→ 站点搜索框结构化数据失效。
                      urlTemplate: absUrl(loc, "/search?q={search_term_string}"),
                    },
                    "query-input": "required name=search_term_string",
                  },
                },
                {
                  "@type": "NewsMediaOrganization",
                  "@id": `${SITE_URL}/#organization`,
                  name: d.siteName,
                  // GEO / 新闻知识图谱：明确本站是新闻发布者实体，
                  // 让 Google 新闻与 AI 引擎按 NewsMediaOrganization 解析发布者权威。
                  areaServed: "Worldwide",
                  availableLanguage: locales,
                  url: SITE_URL,
                  logo: {
                    "@type": "ImageObject",
                    url: `${SITE_URL}/icons/icon-512.png`,
                    width: 512,
                    height: 512,
                  },
                  // 实体归属信号（外链优化）：把机器可读入口与编辑规范页绑定到本站实体，
                  // 让搜索引擎在外部引用时能正确归并到同一个发布者。
                  sameAs: [`${SITE_URL}/llms.txt`, `${SITE_URL}/rss.xml`, `${SITE_URL}/atom.xml`],
                  publishingPrinciples: `${SITE_URL}/${loc}/about`,
                  ethicsPolicy: `${SITE_URL}/${loc}/about`,
                  correctionsPolicy: `${SITE_URL}/${loc}/about`,
                  knowsAbout: ["technology", "technology news", "artificial intelligence", "science", "science news", "health", "health news", "medical research", "business", "finance", "culture", "world news", "multilingual journalism", "original reporting"],
                  contactPoint: {
                    "@type": "ContactPoint",
                    contactType: "editorial",
                    url: `${SITE_URL}/${loc}/about`,
                    availableLanguage: locales,
                  },
                },
              ],
            }),
          }}
        />
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${d.siteName} RSS`}
          href={`${SITE_URL}/${loc}/rss.xml`}
        />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="starteday RSS"
          href={`${SITE_URL}/rss.xml`}
        />
        {/* Atom 是第二个标准订阅入口，供聚合器/阅读器自动发现 */}
        <link
          rel="alternate"
          type="application/atom+xml"
          title="starteday Atom"
          href={`${SITE_URL}/atom.xml`}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('sd_theme')||localStorage.getItem('gh_theme');if(t!=='light'&&t!=='dark'){t='dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();",
          }}
        />
        <Header locale={loc} />
        <GeoLocaleGuard locale={loc} />
        <AuthProvider locale={loc}>
          <VideoModalProvider locale={loc}>{children}</VideoModalProvider>
          <Footer locale={loc} />
          <Suspense fallback={null}>
            <BottomNav locale={loc} />
          </Suspense>
        </AuthProvider>
        <BackToTop />
        <PwaRegister />
        {/* Adsterra popunder — 全站广告位。用原生 script 让完整标签进入 SSR HTML，
            否则 next/script 只输出 preload、真实标签靠客户端注入，广告脚本不够稳。
            属性与官方代码逐字一致：async / fetchpriority="high" / data-cfasync="false"。 */}
        <div id="container-5817c941cc4410d39dbf0dbc39480cbc" />
        <script
          async
          fetchPriority="high"
          data-cfasync="false"
          src="https://bicea.org/21/5817c941cc4410d39dbf0dbc39480cbc"
        />
        {/* Adsterra iframe banner 468x60 — atOptions 定义必须在加载脚本之前，逐字还原 */}
        <script
          data-cfasync="false"
          dangerouslySetInnerHTML={{
            __html:
              "atOptions = { 'key' : '3e49078f7af09ee718d21987b3623ea6', 'format' : 'iframe', 'height' : 60, 'width' : 468, 'params' : {} };",
          }}
        />
        <script data-cfasync="false" src="https://bicea.org/22/3e49078f7af09ee718d21987b3623ea6" />
        {/* Adsterra iframe banner 160x300 — atOptions 定义紧跟加载脚本，避免全局变量覆盖 */}
        <script
          data-cfasync="false"
          dangerouslySetInnerHTML={{
            __html:
              "atOptions = { 'key' : '639fbde2a8cd11232aafa0a74c4a4bfc', 'format' : 'iframe', 'height' : 300, 'width' : 160, 'params' : {} };",
          }}
        />
        <script data-cfasync="false" src="https://bicea.org/22/639fbde2a8cd11232aafa0a74c4a4bfc" />
        {/* Adsterra 广告脚本 /14/ — 独立脚本，无 atOptions，逐字还原 */}
        <script data-cfasync="false" src="https://bicea.org/14/328f00f19a454625bf269ccedd032be4" />
      </body>
    </html>
  );
}
