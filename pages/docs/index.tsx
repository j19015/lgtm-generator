import { Link } from "@void/react";
import { DOCS_NAV, DocsHeader } from "../../components/docs";
import { localePath, useLang } from "../../components/i18n";

// 開発者向けの入口。ページの一覧は components/docs.tsx の DOCS_NAV から作る。英語版（/en/docs）も同じ部品
export default function DocsIndex() {
  const lang = useLang();
  const en = lang === "en";
  return (
    <>
      <DocsHeader
        title={en ? "API & MCP" : "API・MCP"}
        lede={
          en
            ? "The LGTM images in the gallery work outside the browser too. None of these need an API key or a sign-in."
            : "ギャラリーの LGTM 画像は、ブラウザの外からも使えます。どれもキーとログインはいりません。"
        }
      />
      <ul className="docs-cards">
        {DOCS_NAV.slice(1).map((item) => (
          <li key={item.href}>
            <Link href={localePath(lang, item.href)} className="docs-card">
              <h2 className="docs-card__title">{item.label[lang]}</h2>
              <span className="docs-card__summary">{item.summary[lang]}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href={localePath(lang, "/extension")} className="docs-card">
            <h2 className="docs-card__title">{en ? "Chrome extension" : "Chrome 拡張"}</h2>
            <span className="docs-card__summary">
              {en ? "Paste from the GitHub comment box with a button or the right-click menu." : "GitHub のコメント欄から、ボタンや右クリックで貼れます。"}
            </span>
          </Link>
        </li>
      </ul>
      {en ? (
        <p className="docs-foot">
          A table of contents for AI agents is at <a href="/llms.txt">/llms.txt</a>. Send questions about the rules and bug reports to{" "}
          <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">
            GitHub Issues
          </a>
          . Use of the images follows the <Link href="/en/terms">terms of use</Link>.
        </p>
      ) : (
        <p className="docs-foot">
          AI のエージェント向けの目次は <a href="/llms.txt">/llms.txt</a> にあります。決まりや不具合の連絡は <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">GitHub の Issues</a> へどうぞ。画像の利用は
          <Link href="/terms">利用規約</Link>に従います。
        </p>
      )}
    </>
  );
}
