import { Link } from "@void/react";
import { useLang } from "../components/i18n";
import { TERMS_VERSION } from "../src/terms";

// 中身を変えたら src/terms.ts の TERMS_VERSION を上げる。英語版（/en/terms）も同じ版で、日本語と英語を一緒に直す。
// 英語版は参考の訳で、食い違うときは日本語版に従う（多くのサービスと同じ）
export default function Terms() {
  return useLang() === "en" ? <TermsEn /> : <TermsJa />;
}

function TermsEn() {
  return (
    <article className="prose">
      <h1 className="page-title">Terms of use</h1>
      <p className="terms__updated">Last updated: {updatedLabelEn(TERMS_VERSION)}</p>
      <p>
        lgtmkit (“the service”) is run by an individual for sharing LGTM images to paste in code reviews. Please read these terms before using it.
      </p>
      <p>
        This English version is a translation for your convenience. If it differs from the{" "}
        <a href="/terms" hrefLang="ja" lang="ja">
          Japanese version
        </a>
        , the Japanese version prevails.
      </p>

      <h2 id="use">Using images</h2>
      <ul>
        <li>You may freely paste images from the gallery into pull requests, chats, and the like.</li>
        <li>
          Images made from Wikimedia Commons photos follow the license of the original photo. For CC BY photos, keep the credit on the detail page (the copied Markdown links to the detail page).
        </li>
        <li>Images uploaded by users may be used only as LGTM images in code reviews and similar contexts.</li>
      </ul>

      <h2>Uploading</h2>
      <ul>
        <li>You need to sign in with GitHub to upload.</li>
        <li>You may only upload images you hold the rights to, such as photos you took or pictures you drew.</li>
        <li>
          You may not upload: other people’s works or images found online; photos in which people’s faces are clearly visible; anime or game characters, logos, or products; violent or sexual content; discriminatory or hurtful content; information that identifies a person or place, such as addresses or license plates.
        </li>
        <li>
          You keep the rights to the images you upload. You grant the service, free of charge, permission to display and serve the images, and permission for users to use them as LGTM images.
        </li>
        <li>
          Uploaded images are checked automatically with Cloudflare Workers AI, and the operator reviews them before they are published in the gallery. Before review, images that raised no concerns in the automatic check are served to anyone who has the URL, so that the uploader can paste them into PRs (they are not shown in the gallery, search, or the extension). If an image is declined in review, or is reported before review, we stop serving it, and it will gradually stop showing where it was pasted. Images that the automatic check finds clearly against these terms are rejected without being stored. We may decline to publish images that don’t fit these terms without giving a reason.
        </li>
        <li>
          You can delete your uploads at any time from <Link href="/en/me">My uploads</Link>. Copies of images that were already pasted may remain on GitHub and elsewhere for a while.
        </li>
      </ul>

      <h2>Reports and removal</h2>
      <ul>
        <li>To report a problem with an image, use “Report a problem” on its detail page. When an image gets 3 reports, it is hidden automatically and the operator reviews it. Images not yet reviewed, and images the automatic check flagged, are hidden after a single report.</li>
        <li>If your work is being used without permission, please contact us through a report as well. We will remove it after checking.</li>
        <li>We may stop people who repeatedly upload images that break these terms from uploading.</li>
      </ul>

      <h2>What we record</h2>
      <ul>
        <li>
          When you sign in with GitHub, we store your GitHub display name, avatar, email address, and sign-in records. Your display name appears as the uploader on the image’s detail page. We don’t show your email address or use it to contact you.
        </li>
        <li>
          To limit repeated creation and count duplicate reports, we store a salted hash of your IP address. We don’t store the IP address itself.
        </li>
        <li>Uploaded images are re-encoded as 800×500 WebP. We don’t keep the original image or its metadata, such as location.</li>
        <li>
          We use Cloudflare Web Analytics to count page views. It doesn’t use cookies or collect personally identifiable information such as IP addresses.
        </li>
        <li>
          We use cookies to remember your sign-in, your color theme, and your recently copied images and favorites (image IDs only). We don’t use them for ads or analytics.
        </li>
      </ul>

      <h2>Other</h2>
      <ul>
        <li>We may change or stop the service without notice.</li>
        <li>The operator is not liable for any damages arising from use of the service.</li>
        <li>When these terms change, we will announce it on this page.</li>
        <li>
          For questions, please use <a href="https://github.com/j19015/lgtmkit/issues">GitHub Issues</a>.
        </li>
      </ul>
    </article>
  );
}

function TermsJa() {
  return (
    <article className="prose">
      <h1 className="page-title">利用規約</h1>
      <p className="terms__updated">最終更新: {updatedLabel(TERMS_VERSION)}</p>
      <p>
        lgtmkit（以下「このサービス」）は、コードレビューに貼る LGTM 画像を共有するための個人運営のサービスです。使う前にお読みください。
      </p>

      <h2 id="use">画像を使う</h2>
      <ul>
        <li>ギャラリーの画像は、プルリクエストやチャットなどで自由に貼れます。</li>
        <li>
          Wikimedia Commons の写真から作った画像は、元の写真のライセンスに従います。CC BY の写真は、詳細ページのクレジットを消さずに使ってください（コピーされる Markdown は詳細ページにリンクしています）。
        </li>
        <li>利用者が投稿した画像は、LGTM 画像としてコードレビューなどで使う範囲で利用できます。</li>
      </ul>

      <h2>投稿する</h2>
      <ul>
        <li>投稿には GitHub のログインが必要です。</li>
        <li>投稿できるのは、自分で撮った写真や描いた絵など、自分に権利のある画像だけです。</li>
        <li>
          次のものは投稿できません。他の人の作品や拾った画像、人の顔がはっきり写った写真、アニメ・ゲームのキャラクターやロゴ・商品、暴力や性的な表現、差別や誰かを傷つける内容、住所や車のナンバーなど人や場所が分かる情報。
        </li>
        <li>
          投稿した画像の権利は投稿者に残ります。投稿者は、このサービスが画像を表示・配信し、利用者が LGTM 画像として使うことを無償で許可するものとします。
        </li>
        <li>
          投稿された画像は、Cloudflare の Workers AI で自動チェックしたうえで、運営者が確認してからギャラリーに公開します。確認の前でも、自動チェックで気になる点が無かった画像は、投稿者が PR などに貼れるよう、URL を知っている人に配信します（ギャラリーや検索、拡張には出しません）。確認で公開を見送った画像や、報告を受けた確認前の画像は、配信を止めるため、貼った場所でも順次表示されなくなります。自動チェックで明らかに規約に反すると判断されたものは、保存せずにお断りします。規約に合わないものは、理由を示さずに公開を見送ることがあります。
        </li>
        <li>
          自分の投稿は、<Link href="/me">自分の投稿</Link>からいつでも消せます。ただし、すでに貼られた画像の写しが GitHub などに一時的に残ることがあります。
        </li>
      </ul>

      <h2>報告と削除</h2>
      <ul>
        <li>問題のある画像は、詳細ページの「問題を報告」から知らせてください。報告が3件集まると自動で非公開になり、運営者が確認します。確認前の画像と、自動チェックで要注意だった画像は、1件で非公開になります。</li>
        <li>
          自分の作品が無断で使われている場合も、同じく報告からご連絡ください。確認のうえ削除します。
        </li>
        <li>規約に反する投稿を繰り返した人は、投稿できなくすることがあります。</li>
      </ul>

      <h2>記録するもの</h2>
      <ul>
        <li>
          GitHub でログインすると、GitHub の表示名・アイコン・メールアドレスと、ログインの記録を保存します。表示名は投稿者として画像の詳細ページに出ます。メールアドレスは表示せず、連絡にも使いません。
        </li>
        <li>
          連続作成の制限と報告の重複を数えるために、IP アドレスをソルト付きでハッシュにした値を保存します。IP アドレスそのものは保存しません。
        </li>
        <li>投稿された画像は 800×500 の WebP に作り直して保存し、元の画像と位置情報などのメタデータは残しません。</li>
        <li>
          ページの閲覧数を数えるために Cloudflare Web Analytics を使います。この計測は Cookie を使わず、IP アドレスなど個人を特定できる情報は集めません。
        </li>
        <li>
          Cookie は、ログインの状態、画面の色の設定、最近コピーした画像とお気に入り（どちらも画像の ID だけ）を覚えるために使います。広告や計測には使いません。
        </li>
      </ul>

      <h2>そのほか</h2>
      <ul>
        <li>このサービスは予告なく内容を変えたり、止めたりすることがあります。</li>
        <li>このサービスを使ったことで生じた損害について、運営者は責任を負いません。</li>
        <li>規約を変えたときは、このページで知らせます。</li>
        <li>
          問い合わせは <a href="https://github.com/j19015/lgtmkit/issues">GitHub の Issues</a> へどうぞ。
        </li>
      </ul>
    </article>
  );
}

// "2026-12-14.3" を「December 14, 2026 (version 3)」にする
function updatedLabelEn(version: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:\.(\d+))?$/.exec(version);
  if (!m) return version;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  return m[4] ? `${date} (version ${m[4]})` : date;
}

// "2026-12-14.3" を「2026年12月14日（第3版）」にする
function updatedLabel(version: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:\.(\d+))?$/.exec(version);
  if (!m) return version;
  const date = `${Number(m[1])}年${Number(m[2])}月${Number(m[3])}日`;
  return m[4] ? `${date}（第${m[4]}版）` : date;
}
