// GTM 容器 GTM-WQDP5NTR（用户 2026-12-03 要求接入）。
// 用 GTM 官方标准内联写法（gtm.js + dataLayer），在 <body> 顶部最先加载，
// 保证后续所有页面浏览/点击事件都能被容器捕获。noscript iframe 覆盖禁用 JS 的访客。
const GTM_ID = "GTM-WQDP5NTR";

export default function GoogleTagManager() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`,
        }}
      />
      <noscript>
        <iframe
          src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
          height="0"
          width="0"
          style={{ display: "none", visibility: "hidden" }}
          title="gtm"
        />
      </noscript>
    </>
  );
}
