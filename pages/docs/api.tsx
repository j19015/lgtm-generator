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
import { type Lang, localePath, useLang } from "../../components/i18n";
import { CAPTION_GROUPS, CAPTIONS } from "../../src/captions";
import { TAGS } from "../../src/tags";

// 公開 API の説明。順番は Unsplash と GIPHY のドキュメントにならい、
// すぐ試す → 決まり → 画像の形 → エンドポイント → エラー とした（docs/devlog/2026-12-14/search-and-api-docs.md）。
// 例の画像は本番に実在する1枚（ラッコ、CC BY 2.0）。Chrome 拡張（extension/lib/api.js）もこの API だけで動いている。
// routes/api/images/ の挙動を変えたら、このページ（日本語と英語の両方）と README の「API」、/llms.txt もそろえる。
// 英語版は /en/docs/api（pages/en/docs/api.tsx がこの部品を使う）
const ORIGIN = "https://lgtmkit.com";

const QUICK_CURL = `curl ${ORIGIN}/api/images/random`;

const QUICK_FETCH = `const res = await fetch("${ORIGIN}/api/images/random");
const { image } = await res.json();
console.log(image.markdown);`;

const QUICK_NODE: Record<Lang, string> = {
  ja: `// Node.js 18 以上。lgtm.mjs として保存し、node lgtm.mjs で動かします
const res = await fetch("${ORIGIN}/api/images/random");
if (!res.ok) throw new Error(\`\${res.status}: \${await res.text()}\`);
const { image } = await res.json();
console.log(image.markdown); // PR のコメントにそのまま貼れます`,
  en: `// Node.js 18 or later. Save as lgtm.mjs and run node lgtm.mjs
const res = await fetch("${ORIGIN}/api/images/random");
if (!res.ok) throw new Error(\`\${res.status}: \${await res.text()}\`);
const { image } = await res.json();
console.log(image.markdown); // Paste it into a PR comment as is`,
};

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
  "tags": ["cute", "animal", "sea-life"],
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

function joined(values: readonly string[], sep = "・") {
  return values.map((v, i) => (
    <span key={v}>
      {i > 0 && sep}
      <code>{v}</code>
    </span>
  ));
}

export default function ApiDocs() {
  const lang = useLang();
  const en = lang === "en";
  const sep = en ? ", " : "・";
  return (
    <>
      <DocsHeader
        eyebrow="REST API"
        title="API"
        lede={
          en ? (
            <>
              Returns the gallery’s images as JSON. No API key or sign-in needed. The <Link href="/en/extension">Chrome extension</Link> runs on this API alone.
            </>
          ) : (
            <>
              ギャラリーの画像を JSON で返します。キーもログインもいりません。<Link href="/extension">Chrome 拡張</Link>
              も、この API だけで動いています。
            </>
          )
        }
        facts={[
          { label: en ? "Base URL" : "ベース URL", value: <code>{ORIGIN}</code> },
          { label: en ? "Format" : "形式", value: en ? "JSON (UTF-8)" : "JSON（UTF-8）" },
          { label: en ? "Auth" : "認証", value: en ? "None" : "不要" },
          { label: "CORS", value: en ? "Readable from any site" : "どのサイトからでも読める" },
        ]}
      />

      <DocsToc
        items={[
          { id: "quickstart", label: en ? "Quick start" : "すぐ試す" },
          { id: "rules", label: en ? "Usage rules" : "使うときの決まり" },
          { id: "image", label: en ? "Image object" : "画像の形" },
          { id: "list", label: "GET /api/images" },
          { id: "random", label: "GET /api/images/random" },
          { id: "one", label: "GET /api/images/:id" },
          { id: "file", label: "GET /i/:id.webp" },
          { id: "errors", label: en ? "Errors" : "エラー" },
        ]}
      />

      <DocsSection id="quickstart" title={en ? "Quick start" : "すぐ試す"}>
        {en ? (
          <p>
            Get one random image. Paste the returned <code>markdown</code> into a PR comment and the image shows up.
          </p>
        ) : (
          <p>
            おまかせの1枚を取ります。返ってきた <code>markdown</code> を PR のコメントに貼れば、そのまま画像が出ます。
          </p>
        )}
        <CodeBlock label={en ? "Terminal" : "ターミナル"} code={QUICK_CURL} />
        <CodeBlock label={en ? "JavaScript in the browser" : "ブラウザの JavaScript"} code={QUICK_FETCH} />
        <CodeBlock label={en ? "Server (Node.js)" : "サーバー（Node.js）"} code={QUICK_NODE[lang]} />
        {en ? (
          <p className="docs-hint">
            To copy to the clipboard in a browser, call <code>navigator.clipboard.writeText()</code> inside a click handler. It can’t write just because the page
            loaded.
          </p>
        ) : (
          <p className="docs-hint">
            ブラウザでクリップボードに入れるときは、<code>navigator.clipboard.writeText()</code> をボタンのクリックの中で呼んでください。ページを開いただけでは書き込めません。
          </p>
        )}
      </DocsSection>

      <DocsSection id="rules" title={en ? "Usage rules" : "使うときの決まり"}>
        {en ? (
          <ol className="docs-rules">
            <li>
              <strong>Keep the credit.</strong>
              When you post an image, keep the link to its detail page (<code>pageUrl</code>). CC BY photos require the title and author to be shown. Using{" "}
              <code>markdown</code> as is takes care of that.
            </li>
            <li>
              <strong>Use the image URL as returned.</strong>
              Show <code>imageUrl</code> directly. Don’t save and redistribute the images or photos, or host them somewhere else.
            </li>
            <li>
              <strong>Don’t call too often.</strong>
              Each IP address can make up to 120 reads a minute. Beyond that you get <code>429</code>; wait for the number of seconds in <code>Retry-After</code>. Cache
              lists where you can.
            </li>
          </ol>
        ) : (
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
        )}
        {en ? (
          <DocsNote>
            Use of the images follows the <Link href="/en/terms">terms of use</Link>. Images whose photographers ask for removal, or that are hidden after a
            report, stop being returned without notice.
          </DocsNote>
        ) : (
          <DocsNote>
            画像の利用は<Link href="/terms">利用規約</Link>に従います。写真の作者が取り下げを望んだ画像や、通報で非公開になった画像は、予告なく返さなくなります。
          </DocsNote>
        )}
      </DocsSection>

      <DocsSection id="image" title={en ? "Image object" : "画像の形"}>
        <p>{en ? "Every endpoint returns images in this shape." : "どの API も、画像を次の形で返します。"}</p>
        <CodeBlock label={en ? "Image" : "画像"} code={SAMPLE_IMAGE} />
        {en ? (
          <DocsTable head={["Field", "Description"]}>
            <DocsRow name="id">10-character ID</DocsRow>
            <DocsRow name="caption">The text on the image. One of {joined(CAPTIONS, sep)}</DocsRow>
            <DocsRow name="imageUrl">URL of the image (WebP, 800×500)</DocsRow>
            <DocsRow name="thumbUrl">URL of a small image for lists (WebP, 400×250). Post imageUrl in PRs</DocsRow>
            <DocsRow name="width">Width (px)</DocsRow>
            <DocsRow name="height">Height (px)</DocsRow>
            <DocsRow name="pageUrl">URL of the detail page, which has the photo credit</DocsRow>
            <DocsRow name="markdown">
              <code>[![caption](imageUrl)](pageUrl)</code>. This is what you paste into a PR
            </DocsRow>
            <DocsRow name="credit">
              Credit for images made from Wikimedia Commons photos (title, author, source URL, license). <code>null</code> for uploaded images
            </DocsRow>
            <DocsRow name="uploader">
              <code>{`{ "name": "uploader's display name" }`}</code> for uploaded images, otherwise <code>null</code>
            </DocsRow>
            <DocsRow name="tags">
              Tags such as <code>cat</code> and <code>dog</code> (see <code>tag</code> below). Set automatically from the photo’s Commons categories and title, and
              fixed by hand. Empty for images not tagged yet
            </DocsRow>
            <DocsRow name="copyCount">Number of times copied (used for the “popular” order)</DocsRow>
            <DocsRow name="createdAt">When it was made (ISO 8601, UTC)</DocsRow>
          </DocsTable>
        ) : (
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
            <DocsRow name="tags">
              <code>cat</code>・<code>dog</code> などのタグ（下の <code>tag</code> を参照）。写真の Commons のカテゴリと名前から自動で付け、運営者が直します。まだ付けていない画像では空です
            </DocsRow>
            <DocsRow name="copyCount">コピーされた回数（「よく使われている」の並びに使う）</DocsRow>
            <DocsRow name="createdAt">作った日時（ISO 8601、UTC）</DocsRow>
          </DocsTable>
        )}
        {en ? (
          <DocsNote>
            Fields may be added, but existing fields won’t be removed or change meaning. Values inside <code>credit</code> (especially <code>creatorUrl</code>) and{" "}
            <code>uploader.name</code> can be <code>null</code>.
          </DocsNote>
        ) : (
          <DocsNote>
            項目を足すことはありますが、今ある項目を消したり意味を変えたりはしません。<code>credit</code> の中の値（とくに <code>creatorUrl</code>）と <code>uploader.name</code> は <code>null</code> のことがあります。
          </DocsNote>
        )}
      </DocsSection>

      <DocsEndpoint
        id="list"
        method="GET"
        path="/api/images"
        summary={en ? "Lists public images, 24 per page." : "公開中の画像の一覧です。24件ずつ返します。"}
      >
        {en ? (
          <DocsTable head={["Query", "Description"]}>
            <DocsRow name="sort">
              <code>new</code> (newest, default), <code>popular</code> (most used), or <code>random</code> (shuffled)
            </DocsRow>
            <DocsRow name="seed">
              Seed for the <code>random</code> order (1 to 2147483646). The same seed keeps the same order across pages. If omitted or out of range, a new one is
              made and returned as <code>seed</code> in the response (<code>null</code> for other orders)
            </DocsRow>
            <DocsRow name="page">Starts at 1 (default 1, max 500)</DocsRow>
            <DocsRow name="q">
              Filters by words. Returns images whose photo title, author, uploader, or caption matches. Latin letters and digits match from the start of a word (
              <code>otter</code> matches Sea-otter, but <code>cat</code> doesn’t match Bobcat); Japanese matches anywhere. Symbols (
              <code>_ - ( ) , . ' /</code>) count as spaces, and words separated by spaces must all match. Full-width letters and digits count as half-width.
              Common Japanese words such as ねこ (cat) and 犬 (dog) are also searched in English (up to 60 characters and 5 words). Those English words must match to
              the end of a word, so searching in English can match more. A value of only symbols returns everything
            </DocsRow>
            <DocsRow name="caption">
              Filters by caption: {joined(captionKeys, sep)}. These differ from the image’s <code>caption</code> values (
              {captionKeys.map((k, i) => (
                <span key={k}>
                  {i > 0 && "; "}
                  <code>{k}</code> → {CAPTION_GROUPS[k].captions.join(", ")}
                </span>
              ))}
              )
            </DocsRow>
            <DocsRow name="tag">
              Filters by tag:{" "}
              {TAGS.map((t, i) => (
                <span key={t.key}>
                  {i > 0 && ", "}
                  <code>{t.key}</code> ({t.en})
                </span>
              ))}
              . Words in <code>q</code> that name a tag (cat, 猫, cute…) also match images with that tag
            </DocsRow>
          </DocsTable>
        ) : (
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
            <DocsRow name="tag">
              タグで絞り込みます。
              {TAGS.map((t, i) => (
                <span key={t.key}>
                  {i > 0 && "、"}
                  <code>{t.key}</code>（{t.ja}）
                </span>
              ))}
              。<code>q</code> の言葉がタグの名前（cat・猫・かわいい など）なら、そのタグの付いた画像にも当たります
            </DocsRow>
          </DocsTable>
        )}
        <CodeBlock label={en ? "Response (images show only some fields)" : "レスポンス（画像は項目を一部だけ載せています）"} code={LIST_RESPONSE} />
        {en ? (
          <p>
            Bad values don’t cause errors; they fall back to defaults (an unknown <code>sort</code> becomes <code>new</code>, <code>page</code> is clamped to 1–500,
            and an unknown <code>caption</code> or <code>tag</code> is ignored). The page size is fixed at 24, and <code>limit</code> is not accepted. To get the next page, pass{" "}
            <code>nextPage</code> as <code>page</code>; <code>null</code> means the last page. Responses are cached on the server for 1 minute, so new images and copy
            counts show up a little late.
          </p>
        ) : (
          <p>
            おかしな値はエラーにせず、既定の値に読み替えます（知らない <code>sort</code> は <code>new</code>、<code>page</code> は 1〜500 に収める、知らない{" "}
            <code>caption</code>・<code>tag</code> は無視）。件数は 24 件で固定で、<code>limit</code> は受け付けません。ページ送りは <code>nextPage</code> を次の <code>page</code> に渡します。<code>null</code> なら最後のページです。応答はサーバー側で1分キャッシュするので、新しい画像やコピー数は少し遅れて出ます。
          </p>
        )}
        <CodeBlock label={en ? "Example" : "例"} code={LIST_CURL} />
      </DocsEndpoint>

      <DocsEndpoint
        id="random"
        method="GET"
        path="/api/images/random"
        summary={en ? "Returns one random public image." : "公開中の画像からおまかせで1枚返します。"}
      >
        <p>
          {en ? (
            <>
              Returns <code>{`{ "image": Image }`}</code>. It changes every time, so it isn’t cached.
            </>
          ) : (
            <>
              <code>{`{ "image": 画像 }`}</code> を返します。毎回変わるので、キャッシュされません。
            </>
          )}
        </p>
        <DocsTable head={en ? ["Query", "Description"] : ["クエリ", "内容"]}>
          <DocsRow name="source">
            {en ? (
              <>
                Optional. <code>commons</code> picks only from Wikimedia Commons photos, without user uploads (the default for the{" "}
                <Link href={localePath(lang, "/docs/github-action")}>GitHub Action</Link>)
              </>
            ) : (
              <>
                省略可。<code>commons</code> にすると Wikimedia Commons の写真だけから選び、利用者の投稿を混ぜません（<Link href="/docs/github-action">GitHub Action</Link> の既定）
              </>
            )}
          </DocsRow>
          <DocsRow name="tag">
            {en ? (
              <>
                Optional. Picks only from images with this tag, e.g. <code>cat</code> for a random cat. Same tags as <a href="#list">GET /api/images</a>. An unknown tag
                returns <code>400</code>, and a tag with no images yet returns <code>404</code>
              </>
            ) : (
              <>
                省略可。そのタグの画像だけから選びます（<code>cat</code> なら猫だけ）。タグは <a href="#list">GET /api/images</a> と同じです。知らないタグは <code>400</code>、まだ画像の無いタグは{" "}
                <code>404</code> を返します
              </>
            )}
          </DocsRow>
        </DocsTable>
      </DocsEndpoint>

      <DocsEndpoint id="one" method="GET" path="/api/images/:id" summary={en ? "Returns one image." : "1枚を返します。"}>
        <p>
          {en ? (
            <>
              Returns <code>{`{ "image": Image }`}</code>. Cached on the server for 5 minutes.
            </>
          ) : (
            <>
              <code>{`{ "image": 画像 }`}</code> を返します。サーバー側で5分キャッシュします。
            </>
          )}
        </p>
      </DocsEndpoint>

      <DocsEndpoint id="file" method="GET" path="/i/:id.webp" summary={en ? "The image file itself (WebP)." : "画像そのもの（WebP）です。"}>
        {en ? (
          <p>
            Cacheable for 1 day, with <code>ETag</code> support. GitHub shows this URL through its own image proxy (camo). Missing or hidden images return 404. The
            body is not JSON and has no fixed shape.
          </p>
        ) : (
          <p>
            1日キャッシュでき、<code>ETag</code> に対応しています。GitHub はこの URL を自前の画像プロキシ（camo）経由で表示します。無い画像や非公開の画像は 404
            を返します。本文は JSON ではなく、決まった形もありません。
          </p>
        )}
      </DocsEndpoint>

      <DocsSection id="errors" title={en ? "Errors" : "エラー"}>
        {en ? (
          <p>
            APIs under <code>/api/images</code> return an HTTP status and <code>error</code> (a message in Japanese) when they fail. Errors carry the CORS headers too,
            so other sites can read them. URLs with a trailing slash redirect with 308 to the URL without it.
          </p>
        ) : (
          <p>
            <code>/api/images</code> で始まる API は、失敗したときに HTTP のステータスと <code>error</code>（日本語の説明）を返します。エラーにも CORS の値が付くので、ほかのサイトからも中身を読めます。末尾にスラッシュを付けた URL は、外した URL へ 308 で移ります。
          </p>
        )}
        <CodeBlock label={en ? "On 404" : "404 のとき"} code={ERROR_BODY} />
        {en ? (
          <DocsTable head={["Status", "When"]}>
            <DocsRow name="404">The ID doesn’t exist, the image was hidden, or there are no images yet (random)</DocsRow>
            <DocsRow name="405">
              Called with a method other than GET. <code>Allow</code> lists the allowed methods (browser preflight <code>OPTIONS</code> gets 204)
            </DocsRow>
            <DocsRow name="429">
              Too many calls in a short time. Wait for the seconds in <code>Retry-After</code>, then try again
            </DocsRow>
            <DocsRow name="500">A server problem. The body may not be JSON. Wait a moment and try again</DocsRow>
          </DocsTable>
        ) : (
          <DocsTable head={["ステータス", "起きるとき"]}>
            <DocsRow name="404">ID が無い、非公開になった、まだ画像が1枚も無い（おまかせ）</DocsRow>
            <DocsRow name="405">
              GET 以外で呼んだ。<code>Allow</code> に使えるメソッドが入ります（ブラウザの事前確認の <code>OPTIONS</code> には 204 を返します）
            </DocsRow>
            <DocsRow name="429">短い間に呼びすぎた。<code>Retry-After</code> の秒数だけ待ってからもう一度どうぞ</DocsRow>
            <DocsRow name="500">サーバーの問題。本文が JSON でないこともあります。少し待ってからもう一度どうぞ</DocsRow>
          </DocsTable>
        )}
        {en ? (
          <DocsNote>
            There are also APIs to make images, count copies, report, and upload, but they exist for this site and the extension. They aren’t meant to be called from
            other sites and may change without notice. Report bugs or request features in{" "}
            <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">
              GitHub Issues
            </a>
            .
          </DocsNote>
        ) : (
          <DocsNote>
            画像を作る、コピーを数える、通報する、投稿する API もありますが、このサイトの画面と拡張のためのものです。ほかのサイトから呼ぶことは想定しておらず、仕様は予告なく変わります。{""}
            不具合や要望は <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">GitHub の Issues</a> へどうぞ。
          </DocsNote>
        )}
        <p className="docs-next">
          {en ? "Next: " : "次に読む: "}
          <Link href={localePath(lang, "/docs/mcp")}>{en ? "Use it from AI reviews (MCP)" : "AI レビューから使う（MCP）"}</Link>
          {en ? " · " : "・"}
          <a href="/llms.txt">{en ? "Summary for AI agents (/llms.txt)" : "AI 向けのまとめ（/llms.txt）"}</a>
        </p>
      </DocsSection>
    </>
  );
}
