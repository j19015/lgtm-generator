import { Link, useRouter, useShared } from "@void/react";
import { useEffect, useRef, useState } from "react";
import { copyText, countCopy, toast } from "../../components/clipboard";
import { CopyStamp } from "../../components/CopyStamp";
import { rememberCopy } from "../../components/recent";
import { formatText, isCopyFormat } from "../../components/copy-formats";
import { FavoriteButton } from "../../components/FavoriteButton";
import { ImageCard } from "../../components/ImageCard";
import { takeFromGallery } from "../../components/from-gallery";
import { localePath, useLang } from "../../components/i18n";
import type { Props } from "./[id].server";
import { recentIdsFromCookie } from "../../src/recent";
import { favoriteIdsFromCookie } from "../../src/favorites";
import { type Tag, tagLabel } from "../../src/tags";
import { tagPagePath } from "../../src/gallery-sort";
import { TagEditor } from "../../components/TagEditor";
import "./detail.css";
import "../tag-row.css";

// 送る値は日本語のまま（審査の画面で読む）。英語のページでは en を見せる
const REASONS = [
  "他の人の作品を無断で使っている",
  "人の顔や個人情報が写っている",
  "不快・不適切な内容",
  "その他",
];
const REASONS_EN: Record<string, string> = {
  他の人の作品を無断で使っている: "Uses someone else’s work without permission",
  人の顔や個人情報が写っている: "Shows a person’s face or personal information",
  "不快・不適切な内容": "Offensive or inappropriate",
  その他: "Other",
};

// このブラウザでコピーもお気に入りもしたことがないか（[id].server.ts と同じ判定）
function isNewcomerCookie(cookie: string): boolean {
  return recentIdsFromCookie(cookie).length === 0 && favoriteIdsFromCookie(cookie).length === 0;
}

// 報告した画像の ID（このブラウザだけ。最大 50 件）
const REPORTED_KEY = "lgtm:reported";
function readReported(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(REPORTED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function rememberReported(id: string) {
  try {
    const list = [id, ...readReported().filter((x) => x !== id)].slice(0, 50);
    localStorage.setItem(REPORTED_KEY, JSON.stringify(list));
  } catch {
    // 保存できなくても報告そのものは届いている
  }
}

export default function Detail({ image, unreviewed, unlisted, newcomer: newcomerOnServer, favorited, others, otherFavorites }: Props) {
  const router = useRouter();
  const lang = useLang();
  const en = lang === "en";
  // この画面のパス（英語版は /en/p/…）。ギャラリーから来たかを、押したリンクのパスで比べる
  const selfPath = localePath(lang, `/p/${image.id}` as const);
  // 先読みしたデータ（最大5分）は、コピーする前の判定のままのことがある。画面でも Cookie を見直す
  // （最初の表示はサーバーと同じ Cookie を見るので、表示はずれない）。確認前の画像には出さない
  // 画像ごとに一度だけ決める（この画面でコピーした途端に帯が消えて、画面が上にずれないように）。
  // 画像が変わったときは、下の「ページを移っても」のところで決め直す
  const decideNewcomer = () => newcomerOnServer && !unreviewed && (typeof document === "undefined" || isNewcomerCookie(document.cookie));
  const [newcomer, setNewcomer] = useState(decideNewcomer);
  const [reported, setReported] = useState(false);
  const { viewer } = useShared();
  // 管理者がタグを直したら、読み直さずにその場で表示を替える（画像を移ったら、その画像のタグに戻る）
  const [tagsFor, setTagsFor] = useState<{ id: string; tags: Tag[] } | null>(null);
  const tags = tagsFor?.id === image.id ? tagsFor.tags : image.tags;
  const [reporting, setReporting] = useState(false);
  // 報告の欄を開いたら、最初の理由へフォーカスを移す（開いたことがキーボードや読み上げでも分かるように）
  const reportRef = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (reporting) reportRef.current?.querySelector("input")?.focus();
  }, [reporting]);
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");
  // ギャラリーの一覧から来たか（開いた時点で一度だけ読む）。来たときは一覧の URL（並び順・絞り込みつき）
  const [backToGallery, setBackToGallery] = useState<string | null>(() => (typeof window !== "undefined" ? takeFromGallery(selfPath) : null));
  const formats = [
    {
      key: "md",
      label: "Markdown",
      hint: en ? "Recommended. The posted image links back to this page" : "おすすめ。貼った画像からこのページに戻れます",
      value: image.markdown,
    },
    { key: "md-img", label: en ? "Markdown (image only)" : "Markdown（画像だけ）", hint: "", value: formatText("md-img", image) },
    {
      key: "html",
      label: "HTML",
      hint: en ? "To set the width" : "幅を指定したいとき",
      value: formatText("html", image),
    },
    { key: "url", label: en ? "Image URL" : "画像の URL", hint: en ? "For Slack and other apps" : "Slack などに貼るとき", value: image.imageUrl },
  ];

  // 押したボタンだけを少しのあいだ「コピーしました」にする。通知は画面の下に出るので、押した場所でも分かるように
  const [copied, setCopied] = useState<string | null>(null);
  const [shot, setShot] = useState(0);
  // この画面で数えたコピーの回数（表示の数に足す）
  const [copiedHere, setCopiedHere] = useState(0);
  // 初めて来た人がコピーしたら、次から楽に貼れる道（Chrome 拡張）を1行だけ出す。拡張が入っていれば出さない
  // （拡張は lgtmkit.com で <html data-lgtm-extension> を付ける。extension/content/site.js）
  const [showNext, setShowNext] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);
  // ページを移っても（ほかの画像へ）押した印を持ち越さない
  const [shownId, setShownId] = useState(image.id);
  if (shownId !== image.id) {
    setShownId(image.id);
    setCopied(null);
    setShot(0);
    setCopiedHere(0);
    // 報告の状態も、戻る道も、画像ごとに決め直す（「ほかの画像」へ移ると同じ画面のまま中身だけ変わる）
    setReported(false);
    setReporting(false);
    setReason(REASONS[0]);
    setNote("");
    setBackToGallery(takeFromGallery(selfPath));
    setShowNext(false);
    setNewcomer(decideNewcomer());
  }

  // D8: このブラウザで報告した画像は、読み直しても「報告済み」にする
  useEffect(() => {
    if (readReported().includes(image.id)) setReported(true);
  }, [image.id]);

  // stamp: 画像を押したときだけ、画像にもスタンプを押す
  async function copy(value: string, label: string, key: string, stamp = false) {
    if (await copyText(value)) {
      countCopy(image.id);
      setCopiedHere((n) => n + 1);
      // 確認前の画像は「最近コピーした画像」に入れない（ギャラリーに出ないものなので、枠だけ使ってしまう）
      // 形式も残し、トップの最近の列で押したときに同じ形式でコピーする（第2期 H20）
      if (!unreviewed) rememberCopy(image, isCopyFormat(key) ? key : "md");
      toast(en ? `${label} copied` : `${label} をコピーしました`);
      // スマホなど指で使う端末には拡張を入れられないので、マウスのある画面だけ
      if (newcomer && !document.documentElement.dataset.lgtmExtension && matchMedia("(pointer: fine)").matches) setShowNext(true);
      setCopied(key);
      if (stamp) setShot((n) => n + 1);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(null), 1800);
    } else {
      toast(en ? "Couldn’t copy" : "コピーできませんでした", "error");
    }
  }

  async function report() {
    const res = await fetch(`/api/images/${image.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // 「その他」は、書いてもらった中身を理由として送る（何が問題か分からないと確かめられない）
      body: JSON.stringify({ reason: reason === "その他" && note.trim() ? `その他: ${note.trim()}` : reason }),
    });
    if (res.ok) {
      const data = (await res.json().catch(() => ({}))) as { duplicate?: boolean };
      setReported(true);
      rememberReported(image.id);
      // 報告が重なると画像が隠れる。先読みしておいた一覧を捨てて、隠れた画像を出さない
      router.flushAll();
      setReporting(false);
      // 押したボタンは消えるので、「報告済み」へフォーカスを返す（第2期 A9）
      requestAnimationFrame(() => document.getElementById("report-toggle")?.focus());
      toast(
        data.duplicate
          ? en
            ? "We already have your report for this image"
            : "この画像の報告は、すでに受け付けています"
          : en
            ? "Thanks. We received your report"
            : "報告を受け付けました。ありがとうございます",
      );
    } else {
      toast(en ? "Couldn’t send the report" : "報告できませんでした", "error");
    }
  }

  const c = image.credit;
  // CC BY の表示に要る「加えた変更」
  const changes = en
    ? `Cropped to 800×500, darkened, and added the text “${image.caption}”`
    : `800×500 に切り抜き、明るさを下げて「${image.caption}」の文字を加えました`;
  return (
    <>
    {newcomer && (
      // 初めて来た人へ。PR の画像を押して来た人は、ここが何のサイトかを知らない（第2期 N6 の1文では気づかれにくかった）
      // 拡張が入っている人（拡張でコピーするのでサイトの Cookie が残らない）には CSS で隠す（detail.css）
      <aside className="detail-intro" aria-label={en ? "About lgtmkit" : "lgtmkit について"}>
        {en ? (
          <p className="detail-intro__lead">
            <strong>lgtmkit</strong> is a free site where one click copies an LGTM image for your PR review. No sign-up needed. Click this image to copy it, too.
          </p>
        ) : (
          <p className="detail-intro__lead">
            <strong>lgtmkit</strong> は、PR レビューに貼る LGTM 画像を押すだけでコピーできる無料のサイトです。登録はいりません。この画像も、押すとコピーできます。
          </p>
        )}
        <p className="detail-intro__sub">
          {en
            ? "Photos are freely licensed works from Wikimedia Commons, plus uploads that passed review."
            : "写真は Wikimedia Commons の自由なライセンスの作品と、審査を通った投稿です。"}
        </p>
        <ul className="detail-intro__links">
          <li>
            <Link href={localePath(lang, "/create")}>{en ? "Make your own from a photo" : "写真から自分で作る"}</Link>
          </li>
          <li>
            <Link href={localePath(lang, "/extension")}>{en ? "Chrome extension for GitHub" : "GitHub で使う Chrome 拡張"}</Link>
          </li>
          <li>
            <Link href={localePath(lang, "/docs/github-action")}>{en ? "Post one on every team approval" : "チームの Approve に自動で貼る"}</Link>
          </li>
        </ul>
      </aside>
    )}
    <article className="detail">
      <div className="detail__media">
        {/* ギャラリーと同じく、画像を押すと Markdown をコピーする */}
        <button
          type="button"
          className="detail__hit"
          onClick={() => copy(image.markdown, "Markdown", "md", true)}
          aria-label={en ? `Copy the Markdown for ${image.caption}` : `${image.caption} の Markdown をコピー`}
          data-stamping={shot > 0 || undefined}
        >
          {/* 名前は外のボタンが持つので、画像は読み上げない（二重に読まれるため。第2期 A17） */}
          <img src={image.imageUrl} width={image.width} height={image.height} alt="" />
          <span className="card__cta" aria-hidden="true">
            {en ? "Copy" : "押すとコピー"}
          </span>
          <CopyStamp shot={shot} onDone={() => setShot(0)} />
        </button>
        {/* 押した画像のすぐ下に出す（右の列の下だと目に入らない） */}
        {showNext && (
          en ? (
            <p className="detail__next">
              Next time, paste with one button in the GitHub comment box. <Link href="/en/extension">See the Chrome extension</Link>
            </p>
          ) : (
            <p className="detail__next">
              貼れたら、次からは GitHub のコメント欄のボタン1つで貼れます。<Link href="/extension">Chrome 拡張を見る</Link>
            </p>
          )
        )}
      </div>

      <div className="detail__side">
        <p className="eyebrow">
          {/* ギャラリーから来たときは履歴で戻る。絞り込みと見ていた位置がそのまま残る */}
          <Link
            href={(backToGallery ?? localePath(lang, "/")) as "/"}
            className="detail__back"
            onClick={(e) => {
              if (backToGallery) {
                e.preventDefault();
                history.back();
              }
            }}
          >
            {en ? "← Gallery" : "← ギャラリー"}
          </Link>
          {/* PR の画像から直接来た人に、ここが何のサイトかを伝える（第2期 N6）。初めての人には上の帯で伝える（帯がある間は CSS で隠す） */}
          {en ? (
            <span className="detail__site">
              lgtmkit copies LGTM images for your PRs in one click. You can also <Link href="/en/create">make your own</Link>.
            </span>
          ) : (
            <span className="detail__site">
              lgtmkit は、PR に貼る LGTM 画像を押すだけでコピーできるサイトです。<Link href="/create">自分で作る</Link>こともできます。
            </span>
          )}
        </p>
        <h1 className="page-title">{image.caption}</h1>
        {/* D6: 文字だけだとどの画像か区別できないので、元の作品名と作者を添える */}
        {image.credit ? (
          <p className="detail__sub">
            {image.credit.title || (en ? "Untitled" : "無題")}
            {image.credit.creator ? ` — ${image.credit.creator}` : ""}
          </p>
        ) : image.uploader?.name ? (
          <p className="detail__sub">
            {en ? "Uploaded by" : "投稿:"} {image.uploader.name}
          </p>
        ) : null}
        {/* タグ。押すとそのタグのページ（/tags/:tag）へ（ギャラリーに出ない限定公開の画像には出さない） */}
        {!unreviewed && tags.length > 0 && (
          <ul className="detail__tags" aria-label={en ? "Tags" : "タグ"}>
            {tags.map((t) => (
              <li key={t}>
                <Link href={localePath(lang, tagPagePath(t))} className="tag-chip">
                  {tagLabel(t, lang)}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {viewer?.isAdmin && <TagEditor key={image.id} imageId={image.id} initial={tags} onSaved={(t) => setTagsFor({ id: image.id, tags: t })} />}

        {unreviewed ? (
          // 限定公開（確認待ち）。投稿者が PR に貼った画像から来た人向け。お気に入りはギャラリーに出るものだけ
          <p className="detail__note">
            {unlisted
              ? en
                ? "The uploader chose not to show this image in the gallery. Only people with the link can see it."
                : "投稿者がギャラリーに出さないことを選んだ画像です。リンクを知っている人だけが見られます。"
              : en
                ? "This image hasn’t been reviewed yet. It isn’t in the gallery; only people with the link can see it."
                : "確認前の画像です。ギャラリーには出ず、リンクを知っている人だけが見られます。"}
          </p>
        ) : (
          <div className="detail__actions">
            <FavoriteButton image={image} variant="detail" initialOn={favorited} />
          </div>
        )}

        <ul className="snippets">
          {formats.map((f) => (
            <li key={f.key} className="snippet">
              <div className="snippet__head">
                <span className="snippet__label">{f.label}</span>
                {f.hint && <span className="snippet__hint">{f.hint}</span>}
              </div>
              <div className="snippet__row">
                <code className="snippet__code">{f.value}</code>
                <button
                  type="button"
                  className="btn btn--small snippet__copy"
                  data-copied={copied === f.key || undefined}
                  // 読み上げは画面下の通知に任せ、ボタンの名前は変えない
                  aria-label={en ? `Copy ${f.label}` : `${f.label} をコピー`}
                  onClick={() => copy(f.value, f.label, f.key)}
                >
                  {/* 2つの文言を重ねて置き、広い方の幅に合わせる（押しても横の欄が動かない） */}
                  <span className="snippet__copy-label" data-show={copied !== f.key || undefined}>
                    {en ? "Copy" : "コピー"}
                  </span>
                  <span className="snippet__copy-label" data-show={copied === f.key || undefined}>
                    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
                      <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {en ? "Copied" : "コピー済み"}
                  </span>
                </button>
              </div>
            </li>
          ))}
        </ul>

        {c && (
          <section className="credit-block" aria-labelledby="credit-title">
            <h2 id="credit-title" className="section-title">
              {en ? "Original photo" : "元の写真"}
            </h2>
            <dl className="credit">
              <dt>{en ? "Title" : "作品"}</dt>
              <dd>
                {c.sourceUrl ? (
                  <a href={c.sourceUrl} rel="noopener">
                    {c.title || (en ? "Untitled" : "無題")}
                  </a>
                ) : (
                  c.title || (en ? "Untitled" : "無題")
                )}
              </dd>
              <dt>{en ? "Author" : "作者"}</dt>
              <dd>{c.creatorUrl ? <a href={c.creatorUrl} rel="noopener">{c.creator}</a> : c.creator || (en ? "Unknown" : "不明")}</dd>
              <dt>{en ? "License" : "ライセンス"}</dt>
              <dd>{c.licenseUrl ? <a href={c.licenseUrl} rel="noopener">{c.license}</a> : c.license}</dd>
              <dt>{en ? "Changes" : "変更"}</dt>
              <dd>{changes}</dd>
            </dl>
          </section>
        )}

        {image.uploader && (
          <section className="credit-block" aria-labelledby="credit-title">
            <h2 id="credit-title" className="section-title">
              {en ? "Upload" : "投稿"}
            </h2>
            <dl className="credit">
              <dt>{en ? "Uploaded by" : "投稿者"}</dt>
              <dd>{image.uploader.name ?? (en ? "Unknown" : "不明")}</dd>
              <dt>{en ? "Changes" : "変更"}</dt>
              <dd>{changes}</dd>
            </dl>
          </section>
        )}

        <p className="detail__foot">
          {/* コピーしたら、この画面の数も 1 足す（サーバーでは数えている。第2期 N17） */}
          <span>{en ? `Copied ${image.copyCount + copiedHere} times` : `${image.copyCount + copiedHere}回コピーされました`}</span>
          <button
            type="button"
            className="linkish"
            id="report-toggle"
            // 報告した後も disabled にしない（フォーカスが body に落ちるため）。押しても何もしない
            onClick={() => !reported && setReporting((v) => !v)}
            aria-disabled={reported || undefined}
            aria-expanded={reported ? undefined : reporting}
            // 開いているときだけ、欄を指す（閉じているときは欄が無い）
            aria-controls={reporting && !reported ? "report" : undefined}
          >
            {reported ? (en ? "Reported" : "報告済み") : en ? "Report a problem" : "問題を報告"}
          </button>
        </p>
        {reporting && !reported && (
          <fieldset className="report" id="report" ref={reportRef}>
            <legend>{en ? "Reason" : "報告の理由"}</legend>
            {REASONS.map((r) => (
              <label key={r} className="report__item">
                <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
                <span>{en ? REASONS_EN[r] : r}</span>
              </label>
            ))}
            {reason === "その他" && (
              <textarea
                className="report__note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                rows={3}
                placeholder={en ? "Briefly describe the problem (up to 200 characters)" : "どんな問題か、短く教えてください（200字まで）"}
                aria-label={en ? "Details" : "報告の中身"}
              />
            )}
            <div className="report__actions">
              <button type="button" className="btn btn--small" onClick={report}>
                {en ? "Send report" : "報告する"}
              </button>
              <button
                type="button"
                className="linkish"
                onClick={() => {
                  setReporting(false);
                  requestAnimationFrame(() => document.getElementById("report-toggle")?.focus());
                }}
              >
                {en ? "Cancel" : "やめる"}
              </button>
            </div>
          </fieldset>
        )}
      </div>
    </article>

    {others.length > 0 && (
      <section className="others" aria-labelledby="others-title">
        <div className="others__head">
          <h2 id="others-title" className="section-title">
            {en ? "More images" : "ほかの画像"}
          </h2>
          <Link href={localePath(lang, "/")} className="linkish">
            {en ? "See the whole gallery" : "ギャラリーをすべて見る"}
          </Link>
        </div>
        <div className="grid">
          {others.map((img) => (
            <ImageCard key={img.id} image={img} favorited={otherFavorites.includes(img.id)} />
          ))}
        </div>
      </section>
    )}
    </>
  );
}

