import { Link } from "@void/react";
import { DOCS_NAV, DocsHeader } from "../../components/docs";

// 開発者向けの入口。ページの一覧は components/docs.tsx の DOCS_NAV から作る
export default function DocsIndex() {
  return (
    <>
      <DocsHeader
        title="開発者向け"
        lede="ギャラリーの LGTM 画像は、ブラウザの外からも使えます。どれもキーとログインはいりません。"
      />
      <ul className="docs-cards">
        {DOCS_NAV.slice(1).map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="docs-card">
              <span className="docs-card__title">{item.label}</span>
              <span className="docs-card__summary">{item.summary}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/extension" className="docs-card">
            <span className="docs-card__title">Chrome 拡張</span>
            <span className="docs-card__summary">GitHub のコメント欄から、ボタンや右クリックで貼れます。</span>
          </Link>
        </li>
      </ul>
      <p className="docs-foot">
        AI のエージェント向けの目次は <a href="/llms.txt">/llms.txt</a> にあります。決まりや不具合の連絡は <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">GitHub の Issues</a> へどうぞ。画像の利用は
        <Link href="/terms">利用規約</Link>に従います。
      </p>
    </>
  );
}
