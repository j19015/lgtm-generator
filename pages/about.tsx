import { Link, useShared } from "@void/react";

export default function About() {
  const { sponsorsUrl } = useShared();
  return (
    <article className="prose">
      <h1 className="page-title">使い方</h1>

      <h2>貼るまでの手順</h2>
      <ol>
        <li>
          <Link href="/">ギャラリー</Link>で気に入った画像を押します。Markdown がクリップボードに入ります。
        </li>
        <li>GitHub のプルリクエストのコメント欄（Approve のコメントでも）に貼り付けます。</li>
        <li>
          好みの画像がなければ、<Link href="/create">ネットの写真から作る</Link>で、誰でも使ってよい写真（CC0・CC BY・パブリックドメイン）を探して作れます。
        </li>
        <li>
          自分で撮った写真は、GitHub でログインして<Link href="/upload">投稿</Link>できます。多くの画像は投稿してすぐ PR に貼れます。ギャラリーへの公開は確認のあとです。
        </li>
      </ol>
      <h2>お気に入りと履歴</h2>
      <ul>
        <li>画像の ☆ を押すとお気に入りに入り、トップページの上のほうに並びます。最近コピーした画像も並ぶので、いつもの1枚をすぐ貼れます。</li>
        <li>
          どちらもログインなしで、このブラウザにだけ保存します。別のブラウザや PC には引き継がれません。Chrome 拡張のお気に入りとも別です。
        </li>
      </ul>
      <h2>キーボードで使う</h2>
      <ul>
        <li>
          ギャラリーで <kbd>/</kbd> を押すと検索欄に移ります。<kbd>r</kbd> で「おまかせでコピー」です。
        </li>
        <li>画像の一覧は、Tab で入ったあと矢印キーで画像を移れます。☆ と「詳細」へは、その画像から Tab で進みます。</li>
      </ul>
      <h2>サイトを開かずに使う</h2>
      <ul>
        <li>
          <Link href="/extension">Chrome 拡張</Link>: GitHub のコメント欄のボタン、右クリック、ショートカットから貼れます。
        </li>
        <li>
          <Link href="/docs/mcp">MCP</Link>: Claude Code などの AI エージェントが PR を承認するとき、LGTM 画像を添えられます。設定に1行足すだけです。
        </li>
        <li>
          <Link href="/docs/api">API</Link>: 画像の一覧やおまかせの1枚を JSON で返します。Slack のボットや自作の道具からどうぞ。
        </li>
      </ul>
      <p>
        コピーされる Markdown は <code>[![LGTM](画像)](詳細ページ)</code> の形です。画像を押した人は、元の写真のクレジットを確かめられます。
      </p>

      <h2>写真とライセンス</h2>
      <ul>
        <li>
          写真は <a href="https://commons.wikimedia.org/" rel="noopener">Wikimedia Commons</a> で公開されている、CC0・パブリックドメイン・CC BY の作品だけを使います。{""}
          改変を禁じる ND と、同じライセンスでの公開を求める SA は使いません。
        </li>
        <li>CC BY の写真は、詳細ページに作品名・作者・ライセンスと、加えた変更を表示しています。</li>
        <li>肖像権や商標の注意書きが付いた作品は使いません。</li>
        <li>Commons の審査を通った写真（Quality images）から、自動でギャラリーに加えています。</li>
      </ul>

      <h2>お願いと禁止事項</h2>
      <ul>
        <li>画像はコードレビューなどでの利用を想定しています。作品の作者を偽ったり、クレジットを消して再配布したりしないでください。</li>
        <li>短時間に大量に画像を作ることはできません（1時間あたりの上限があります）。</li>
        <li>
          権利の侵害や不適切な画像を見つけたら、詳細ページの「問題を報告」から知らせてください。複数の報告が集まった画像は自動で非公開になり、確認のうえ削除します。
        </li>
        <li>写真の作者の方で掲載の取り下げを希望される場合も、同じく報告からご連絡ください。</li>
      </ul>

      <p>
        投稿のルールや、記録するものについては<Link href="/terms">利用規約</Link>にまとめています。
      </p>

      {sponsorsUrl && (
        <>
          <h2>支援について</h2>
          <p>
            このサイトと Chrome 拡張は、個人で作って無料で公開しています。{""}
            役に立ったと思ったら、<a href={sponsorsUrl} rel="noopener">GitHub Sponsors</a> で支援していただけるとうれしいです。
          </p>
        </>
      )}
    </article>
  );
}
