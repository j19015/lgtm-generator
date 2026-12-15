import { Link } from "@void/react";
import {
  CodeBlock,
  DocsEndpoint,
  DocsHeader,
  DocsNote,
  DocsRow,
  DocsSection,
  DocsTable,
  DocsToc,
} from "../../components/docs";
import { CAPTION_GROUPS, CAPTIONS } from "../../src/captions";

// 公開 API の説明。順番は Unsplash と GIPHY のドキュメントにならい、
// すぐ試す → 決まり → 画像の形 → エンドポイント → エラー とした（docs/devlog/2026-12-14/search-and-api-docs.md）。
// 例の画像は本番に実在する1枚（ラッコ、CC BY 2.0）。Chrome 拡張（extension/lib/api.js）もこの API だけで動いている。
// routes/api/images/ の挙動を変えたら、このページと README の「API」、/llms.txt もそろえる
const ORIGIN = "https://lgtmkit.com";

const QUICK_CURL = `curl ${ORIGIN}/api/images/random`;

const QUICK_FETCH = `const res = await fetch("${ORIGIN}/api/images/random");
const { image } = await res.json();
console.log(image.markdown);`;

const QUICK_NODE = `// Node.js 18 以上。lgtm.mjs として保存し、node lgtm.mjs で動かします
const res = await fetch("${ORIGIN}/api/images/random");
if (!res.ok) throw new Error(\`\${res.status}: \${await res.text()}\`);
const { image } = await res.json();
console.log(image.markdown); // PR のコメントにそのまま貼れます`;

const SAMPLE_IMAGE = `{
  "id": "s7hrFK5XLP",
  "caption": "LGTM",
  "imageUrl": "${ORIGIN}/i/s7hrFK5XLP.webp",
  "thumbUrl": "${ORIGIN}/i/s7hrFK5XLP.thumb.webp",
  "pageUrl": "${ORIGIN}/p/s7hrFK5XLP",
  "width": 800,
  "height": 500,
  "markdown": "[![LGTM](${ORIGIN}/i/s7hrFK5XLP.webp)](${ORIGIN}/p/s7hrFK5XLP)",
  "credit": {
    "title": "Sea-otter-morro-bay 13",
    "creator": "Mike Baird from Morro Bay, USA ( bairdphotos.com )",
    "creatorUrl": "https://www.flickr.com/people/72825507@N00",
    "sourceUrl": "https://commons.wikimedia.org/wiki/File:Sea-otter-morro-bay_13.jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "uploader": null,
  "copyCount": 2,
  "createdAt": "2026-12-14T05:30:24.260Z"
}`;

const LIST_RESPONSE = `{
  "images": [
    {
      "id": "s7hrFK5XLP",
      "caption": "LGTM",
      "imageUrl": "${ORIGIN}/i/s7hrFK5XLP.webp",
      "markdown": "[![LGTM](${ORIGIN}/i/s7hrFK5XLP.webp)](${ORIGIN}/p/s7hrFK5XLP)"
    }
  ],
  "nextPage": 2,
  "seed": null
}`;

const LIST_CURL = `curl "${ORIGIN}/api/images?q=otter&caption=lgtm"`;

const ERROR_BODY = `{ "error": "見つかりません" }`;

const captionKeys = Object.keys(CAPTION_GROUPS) as (keyof typeof CAPTION_GROUPS)[];

function joined(values: readonly string[]) {
  return values.map((v, i) => (
    <span key={v}>
      {i > 0 && "・"}
      <code>{v}</code>
    </span>
  ));
}

export default function ApiDocs() {
  return (
    <>
      <DocsHeader
        eyebrow="REST API"
        title="API"
        lede={
          <>
            ギャラリーの画像を JSON で返します。キーもログインもいりません。<Link href="/extension">Chrome 拡張</Link>
            も、この API だけで動いています。
          </>
        }
        facts={[
          { label: "ベース URL", value: <code>{ORIGIN}</code> },
          { label: "形式", value: "JSON（UTF-8）" },
          { label: "認証", value: "不要" },
          { label: "CORS", value: "どのサイトからでも読める" },
        ]}
      />

      <DocsToc
        items={[
          { id: "quickstart", label: "すぐ試す" },
          { id: "rules", label: "使うときの決まり" },
          { id: "image", label: "画像の形" },
          { id: "list", label: "GET /api/images" },
          { id: "random", label: "GET /api/images/random" },
          { id: "one", label: "GET /api/images/:id" },
          { id: "file", label: "GET /i/:id.webp" },
          { id: "errors", label: "エラー" },
        ]}
      />

      <DocsSection id="quickstart" title="すぐ試す">
        <p>おまかせの1枚を取ります。返ってきた <code>markdown</code> を PR のコメントに貼れば、そのまま画像が出ます。</p>
        <CodeBlock label="ターミナル" code={QUICK_CURL} />
        <CodeBlock label="ブラウザの JavaScript" code={QUICK_FETCH} />
        <CodeBlock label="サーバー（Node.js）" code={QUICK_NODE} />
        <p className="docs-hint">
          ブラウザでクリップボードに入れるときは、<code>navigator.clipboard.writeText()</code> をボタンのクリックの中で呼んでください。ページを開いただけでは書き込めません。
        </p>
      </DocsSection>

      <DocsSection id="rules" title="使うときの決まり">
        <ol className="docs-rules">
          <li>
            <strong>クレジットを残す。</strong>
            画像を貼るときは、詳細ページ（<code>pageUrl</code>）へのリンクを残してください。CC BY の写真は、作品名と作者の表示がライセンスの条件です。
            <code>markdown</code> をそのまま使えば満たせます。
          </li>
          <li>
            <strong>画像は返した URL のまま使う。</strong>
            <code>imageUrl</code> を直接表示してください。画像や写真を保存し直して配ったり、別の場所に置き直したりしないでください。
          </li>
          <li>
            <strong>短い間に何度も呼ばない。</strong>
            1つの IP あたり、読み取りは1分に120回までです。超えると <code>429</code> を返すので、<code>Retry-After</code> の秒数だけ待ってください。{""}
            一覧はなるべくキャッシュしてください。
          </li>
        </ol>
        <DocsNote>
          画像の利用は<Link href="/terms">利用規約</Link>に従います。写真の作者が取り下げを望んだ画像や、通報で非公開になった画像は、予告なく返さなくなります。
        </DocsNote>
      </DocsSection>

      <DocsSection id="image" title="画像の形">
        <p>どの API も、画像を次の形で返します。</p>
        <CodeBlock label="画像" code={SAMPLE_IMAGE} />
        <DocsTable head={["フィールド", "内容"]}>
          <DocsRow name="id">10文字の ID</DocsRow>
          <DocsRow name="caption">焼き込んだ文字。{joined(CAPTIONS)} のどれか</DocsRow>
          <DocsRow name="imageUrl">画像（WebP、800×500）の URL</DocsRow>
          <DocsRow name="thumbUrl">一覧に並べる用の小さな画像（WebP、400×250）の URL。PR に貼るのは imageUrl です</DocsRow>
          <DocsRow name="width">幅（px）</DocsRow>
          <DocsRow name="height">高さ（px）</DocsRow>
          <DocsRow name="pageUrl">詳細ページの URL。写真のクレジットがあります</DocsRow>
          <DocsRow name="markdown">
            <code>[![caption](imageUrl)](pageUrl)</code>。PR にはこれを貼ります
          </DocsRow>
          <DocsRow name="credit">
            Wikimedia Commons の写真から作った画像のクレジット（作品名・作者・元の URL・ライセンス）。投稿された画像では <code>null</code>
          </DocsRow>
          <DocsRow name="uploader">
            投稿された画像なら <code>{`{ "name": "投稿した人の表示名" }`}</code>。それ以外は <code>null</code>
          </DocsRow>
          <DocsRow name="copyCount">コピーされた回数（「よく使われている」の並びに使う）</DocsRow>
          <DocsRow name="createdAt">作った日時（ISO 8601、UTC）</DocsRow>
        </DocsTable>
        <DocsNote>
          項目を足すことはありますが、今ある項目を消したり意味を変えたりはしません。<code>credit</code> の中の値（とくに <code>creatorUrl</code>）と <code>uploader.name</code> は <code>null</code> のことがあります。
        </DocsNote>
      </DocsSection>

      <DocsEndpoint id="list" method="GET" path="/api/images" summary="公開中の画像の一覧です。24件ずつ返します。">
        <DocsTable head={["クエリ", "内容"]}>
          <DocsRow name="sort">
            <code>new</code>（新着、既定）・<code>popular</code>（よく使われている）・<code>random</code>（シャッフル）
          </DocsRow>
          <DocsRow name="seed">
            <code>random</code> のときの並びの種（1〜2147483646）。同じ種なら、ページを送っても同じ並びが続きます。省くか範囲の外なら新しく作り、レスポンスの{" "}
            <code>seed</code> で返します（<code>random</code> 以外では <code>null</code>）
          </DocsRow>
          <DocsRow name="page">1 から（既定 1、最大 500）</DocsRow>
          <DocsRow name="q">
            言葉で絞り込みます。写真の名前・作者・投稿者・文字のどれかに当たるものを返します。英数字は語の頭から比べ（<code>otter</code> は
            Sea-otter に当たり、<code>cat</code> は Bobcat に当たりません）、日本語は部分一致です。記号（<code>_ - ( ) , . ' /</code>
            ）は空白として扱い、空白で区切ると、すべてに当たるものだけを返します。全角の英数字は半角として扱います。「ねこ」「犬」など、よく使う日本語は英語にも広げて探します（60文字・5語まで）。広げた英語は語の終わりまで比べるので、英語で探すほうが広く当たることがあります。記号だけの値は、絞り込まずに全件を返します
          </DocsRow>
          <DocsRow name="caption">
            文字で絞り込みます。{joined(captionKeys)}。画像の <code>caption</code> の値とは書き方が違います（
            {captionKeys.map((k, i) => (
              <span key={k}>
                {i > 0 && "、"}
                <code>{k}</code> → {CAPTION_GROUPS[k].captions.join("・")}
              </span>
            ))}
            ）
          </DocsRow>
        </DocsTable>
        <CodeBlock label="レスポンス（画像は項目を一部だけ載せています）" code={LIST_RESPONSE} />
        <p>
          おかしな値はエラーにせず、既定の値に読み替えます（知らない <code>sort</code> は <code>new</code>、<code>page</code> は 1〜500 に収める、知らない{" "}
          <code>caption</code> は無視）。件数は 24 件で固定で、<code>limit</code> は受け付けません。ページ送りは <code>nextPage</code> を次の <code>page</code> に渡します。<code>null</code> なら最後のページです。応答はサーバー側で1分キャッシュするので、新しい画像やコピー数は少し遅れて出ます。
        </p>
        <CodeBlock label="例" code={LIST_CURL} />
      </DocsEndpoint>

      <DocsEndpoint id="random" method="GET" path="/api/images/random" summary="公開中の画像からおまかせで1枚返します。">
        <p>
          <code>{`{ "image": 画像 }`}</code> を返します。毎回変わるので、キャッシュされません。
        </p>
        <DocsTable head={["クエリ", "内容"]}>
          <DocsRow name="source">
            省略可。<code>commons</code> にすると Wikimedia Commons の写真だけから選び、利用者の投稿を混ぜません（<Link href="/docs/github-action">GitHub Action</Link> の既定）
          </DocsRow>
        </DocsTable>
      </DocsEndpoint>

      <DocsEndpoint id="one" method="GET" path="/api/images/:id" summary="1枚を返します。">
        <p>
          <code>{`{ "image": 画像 }`}</code> を返します。サーバー側で5分キャッシュします。
        </p>
      </DocsEndpoint>

      <DocsEndpoint id="file" method="GET" path="/i/:id.webp" summary="画像そのもの（WebP）です。">
        <p>
          1日キャッシュでき、<code>ETag</code> に対応しています。GitHub はこの URL を自前の画像プロキシ（camo）経由で表示します。無い画像や非公開の画像は 404
          を返します。本文は JSON ではなく、決まった形もありません。
        </p>
      </DocsEndpoint>

      <DocsSection id="errors" title="エラー">
        <p>
          <code>/api/images</code> で始まる API は、失敗したときに HTTP のステータスと <code>error</code>（日本語の説明）を返します。エラーにも CORS の値が付くので、ほかのサイトからも中身を読めます。末尾にスラッシュを付けた URL は、外した URL へ 308 で移ります。
        </p>
        <CodeBlock label="404 のとき" code={ERROR_BODY} />
        <DocsTable head={["ステータス", "起きるとき"]}>
          <DocsRow name="404">ID が無い、非公開になった、まだ画像が1枚も無い（おまかせ）</DocsRow>
          <DocsRow name="405">
            GET 以外で呼んだ。<code>Allow</code> に使えるメソッドが入ります（ブラウザの事前確認の <code>OPTIONS</code> には 204 を返します）
          </DocsRow>
          <DocsRow name="429">短い間に呼びすぎた。<code>Retry-After</code> の秒数だけ待ってからもう一度どうぞ</DocsRow>
          <DocsRow name="500">サーバーの問題。本文が JSON でないこともあります。少し待ってからもう一度どうぞ</DocsRow>
        </DocsTable>
        <DocsNote>
          画像を作る、コピーを数える、通報する、投稿する API もありますが、このサイトの画面と拡張のためのものです。ほかのサイトから呼ぶことは想定しておらず、仕様は予告なく変わります。{""}
          不具合や要望は <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">GitHub の Issues</a> へどうぞ。
        </DocsNote>
        <p className="docs-next">
          次に読む: <Link href="/docs/mcp">AI レビューから使う（MCP）</Link>・<a href="/llms.txt">AI 向けのまとめ（/llms.txt）</a>
        </p>
      </DocsSection>
    </>
  );
}
