import { Link } from "@void/react";
import type { ReactNode } from "react";
import { copyText, toast } from "../../components/clipboard";
import { CAPTION_GROUPS } from "../../src/captions";

// 公開 API の仕様。例の画像は本番に実在する1枚（ラッコ、CC BY 2.0）。
// Chrome 拡張（extension/lib/api.js）もこの API だけで動いている。
// routes/api/images/ の挙動を変えたら、このページと README の「API」もそろえる
const ORIGIN = "https://lgtmkit.com";

const SAMPLE_IMAGE = `{
  "id": "s7hrFK5XLP",
  "caption": "LGTM",
  "imageUrl": "${ORIGIN}/i/s7hrFK5XLP.webp",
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
  "images": [ /* 上の形の画像が最大 24 件 */ ],
  "nextPage": 2,
  "seed": null
}`;

const CURL = `curl "${ORIGIN}/api/images?q=otter&caption=lgtm"`;

const FETCH = `const res = await fetch("${ORIGIN}/api/images/random");
const { image } = await res.json();
await navigator.clipboard.writeText(image.markdown);`;

const captionKeys = Object.keys(CAPTION_GROUPS) as (keyof typeof CAPTION_GROUPS)[];

export default function ApiDocs() {
  return (
    <article className="apidoc">
      <header className="apidoc__head">
        <p className="eyebrow">Developers</p>
        <h1 className="page-title">API</h1>
        <p className="lede">
          ギャラリーの画像を JSON で返します。キーもログインもいりません。
          <Link href="/extension">Chrome 拡張</Link>も、この API だけで動いています。
        </p>
        <dl className="apidoc__facts">
          <div>
            <dt>ベース URL</dt>
            <dd>
              <code>{ORIGIN}</code>
            </dd>
          </div>
          <div>
            <dt>形式</dt>
            <dd>JSON（UTF-8）</dd>
          </div>
          <div>
            <dt>認証</dt>
            <dd>不要</dd>
          </div>
          <div>
            <dt>CORS</dt>
            <dd>
              読み取りの API と画像は <code>*</code> を許可
            </dd>
          </div>
        </dl>
      </header>

      <nav className="apidoc__toc" aria-label="目次">
        <a href="#image">画像の形</a>
        <a href="#list">GET /api/images</a>
        <a href="#random">GET /api/images/random</a>
        <a href="#one">GET /api/images/:id</a>
        <a href="#copy">POST /api/images/:id/copy</a>
        <a href="#file">GET /i/:id.webp</a>
        <a href="#rules">使うときのお願い</a>
      </nav>

      <section id="image" className="apidoc__section">
        <h2>画像の形</h2>
        <p>
          どの API も、画像を次の形で返します。PR に貼るなら <code>markdown</code> をそのまま使ってください。画像を押すと詳細ページに飛び、写真のクレジットが見られます。
        </p>
        <Code label="画像" text={SAMPLE_IMAGE} />
        <table className="apidoc__table">
          <tbody>
            <Field name="caption">
              焼き込んだ文字。{captionKeys.flatMap((k) => CAPTION_GROUPS[k].captions).map((c, i) => (
                <span key={c}>
                  {i > 0 && "・"}
                  <code>{c}</code>
                </span>
              ))}{" "}
              のどれか
            </Field>
            <Field name="markdown">
              <code>[![caption](imageUrl)](pageUrl)</code>
            </Field>
            <Field name="credit">
              Wikimedia Commons の写真から作った画像のクレジット。投稿された画像では <code>null</code>
            </Field>
            <Field name="uploader">
              投稿された画像なら <code>{`{ "name": "投稿した人の表示名" }`}</code>。それ以外は <code>null</code>
            </Field>
            <Field name="copyCount">コピーされた回数（「よく使われている」の並びに使う）</Field>
          </tbody>
        </table>
      </section>

      <Endpoint id="list" method="GET" path="/api/images" summary="公開中の画像の一覧。24 件ずつ返します。">
        <table className="apidoc__table">
          <thead>
            <tr>
              <th scope="col">クエリ</th>
              <th scope="col">内容</th>
            </tr>
          </thead>
          <tbody>
            <Field name="sort">
              <code>new</code>（新着、既定）・<code>popular</code>（よく使われている）・<code>random</code>（シャッフル）
            </Field>
            <Field name="seed">
              <code>random</code> のときの並びの種（1〜2147483646）。同じ種なら、ページを送っても同じ並びが続きます。省くと新しく作り、
              レスポンスの <code>seed</code> で返します
            </Field>
            <Field name="page">1 から（既定 1、最大 500）</Field>
            <Field name="q">
              言葉で絞り込みます。写真の名前・作者・投稿者・文字のどれかに含まれるもの。空白で区切ると、すべてを含むものだけ。
              「ねこ」「犬」など、よく使う日本語は英語にも広げて探します（60 文字まで）
            </Field>
            <Field name="caption">
              文字で絞り込みます。
              {captionKeys.map((k, i) => (
                <span key={k}>
                  {i > 0 && "・"}
                  <code>{k}</code>
                </span>
              ))}
              。<code>lgtm</code> は LGTM・LGTM!・LGTM!! をまとめて返します
            </Field>
          </tbody>
        </table>
        <Code label="レスポンス" text={LIST_RESPONSE} />
        <p>
          <code>nextPage</code> が <code>null</code> なら最後のページです。
        </p>
        <Code label="例" text={CURL} copyable />
      </Endpoint>

      <Endpoint id="random" method="GET" path="/api/images/random" summary="公開中の画像からおまかせで1枚。">
        <p>
          <code>{`{ "image": 画像 }`}</code> を返します。キャッシュされません。画像が1枚も無いときは 404 です。
        </p>
        <Code label="ブラウザから" text={FETCH} copyable />
      </Endpoint>

      <Endpoint id="one" method="GET" path="/api/images/:id" summary="1枚。">
        <p>
          <code>{`{ "image": 画像 }`}</code> を返します。非公開になった画像や、無い ID は 404 です。
        </p>
      </Endpoint>

      <Endpoint id="copy" method="POST" path="/api/images/:id/copy" summary="コピーされたことを知らせます。">
        <p>
          本文はいりません。数えた回数は「よく使われている」の並び順に使います。拡張や道具から貼ったときに呼んでもらえると、人気の画像が上に来ます。
        </p>
      </Endpoint>

      <Endpoint id="file" method="GET" path="/i/:id.webp" summary="画像そのもの（WebP）。">
        <p>
          1日キャッシュできます。GitHub はこの URL を自前の画像プロキシ（camo）経由で表示します。通報などで非公開になった画像は 404 になります。
        </p>
      </Endpoint>

      <section id="rules" className="apidoc__section">
        <h2>使うときのお願い</h2>
        <ul>
          <li>
            画像を貼るときは、詳細ページ（<code>pageUrl</code>）へのリンクを残してください。CC BY の写真は、作品名と作者の表示がライセンスの条件です。<code>markdown</code> を使えば満たせます。
          </li>
          <li>一覧はなるべくキャッシュし、短い間に何度も取り直さないでください。</li>
          <li>
            画像を作る <code>POST /api/images</code> や通報、投稿の API もありますが、このサイトの画面から使うためのものです。仕様は予告なく変わります。
          </li>
          <li>
            読み取りの API（このページに書いたもの）は、互換性を保つように変えます。フィールドを足すことはあります。
          </li>
        </ul>
        <p>
          不具合や要望は <a href="https://github.com/j19015/lgtm-generator/issues" rel="noopener">GitHub の Issues</a> へどうぞ。
        </p>
      </section>
    </article>
  );
}

function Endpoint({
  id,
  method,
  path,
  summary,
  children,
}: {
  id: string;
  method: "GET" | "POST";
  path: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="apidoc__section">
      <h2 className="apidoc__endpoint">
        <span className={`apidoc__method apidoc__method--${method.toLowerCase()}`}>{method}</span>
        <code>{path}</code>
      </h2>
      <p className="apidoc__summary">{summary}</p>
      {children}
    </section>
  );
}

function Field({ name, children }: { name: string; children: ReactNode }) {
  return (
    <tr>
      <th scope="row">
        <code>{name}</code>
      </th>
      <td>{children}</td>
    </tr>
  );
}

function Code({ label, text, copyable = false }: { label: string; text: string; copyable?: boolean }) {
  async function copy() {
    if (await copyText(text)) toast("コピーしました");
    else toast("コピーできませんでした", "error");
  }
  return (
    <figure className="apidoc__code">
      <figcaption>
        <span>{label}</span>
        {copyable && (
          <button type="button" className="linkish" onClick={copy}>
            コピー
          </button>
        )}
      </figcaption>
      <pre>
        <code>{text}</code>
      </pre>
    </figure>
  );
}
