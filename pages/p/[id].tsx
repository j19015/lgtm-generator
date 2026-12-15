import { Link, useRouter } from "@void/react";
import { useEffect, useRef, useState } from "react";
import { copyText, countCopy, toast } from "../../components/clipboard";
import { CopyStamp } from "../../components/CopyStamp";
import { rememberCopy } from "../../components/recent";
import { FavoriteButton } from "../../components/FavoriteButton";
import { ImageCard } from "../../components/ImageCard";
import { takeFromGallery } from "../../components/from-gallery";
import type { Props } from "./[id].server";
import "./detail.css";

const REASONS = [
  "他の人の作品を無断で使っている",
  "人の顔や個人情報が写っている",
  "不快・不適切な内容",
  "その他",
];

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

export default function Detail({ image, unreviewed, others }: Props) {
  const router = useRouter();
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  // 報告の欄を開いたら、最初の理由へフォーカスを移す（開いたことがキーボードや読み上げでも分かるように）
  const reportRef = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (reporting) reportRef.current?.querySelector("input")?.focus();
  }, [reporting]);
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");
  // ギャラリーの一覧から来たか（開いた時点で一度だけ読む）。来たときは一覧の URL（並び順・絞り込みつき）
  const [backToGallery, setBackToGallery] = useState<string | null>(() => (typeof window !== "undefined" ? takeFromGallery(`/p/${image.id}`) : null));
  const formats = [
    { key: "md", label: "Markdown", hint: "おすすめ。貼った画像からこのページに戻れます", value: image.markdown },
    { key: "md-img", label: "Markdown（画像だけ）", hint: "", value: `![${image.caption}](${image.imageUrl})` },
    { key: "html", label: "HTML", hint: "幅を指定したいとき", value: `<img src="${image.imageUrl}" alt="${image.caption}" width="400">` },
    { key: "url", label: "画像の URL", hint: "", value: image.imageUrl },
  ];

  // 押したボタンだけを少しのあいだ「コピーしました」にする。通知は画面の下に出るので、押した場所でも分かるように
  const [copied, setCopied] = useState<string | null>(null);
  const [shot, setShot] = useState(0);
  // この画面で数えたコピーの回数（表示の数に足す）
  const [copiedHere, setCopiedHere] = useState(0);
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
    setBackToGallery(takeFromGallery(`/p/${image.id}`));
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
      if (!unreviewed) rememberCopy(image);
      toast(`${label} をコピーしました`);
      setCopied(key);
      if (stamp) setShot((n) => n + 1);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(null), 1800);
    } else {
      toast("コピーできませんでした", "error");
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
      toast(data.duplicate ? "この画像の報告は、すでに受け付けています" : "報告を受け付けました。ありがとうございます");
    } else {
      toast("報告できませんでした", "error");
    }
  }

  const c = image.credit;
  return (
    <>
    <article className="detail">
      <div className="detail__media">
        {/* ギャラリーと同じく、画像を押すと Markdown をコピーする */}
        <button
          type="button"
          className="detail__hit"
          onClick={() => copy(image.markdown, "Markdown", "md", true)}
          aria-label={`${image.caption} の Markdown をコピー`}
          data-stamping={shot > 0 || undefined}
        >
          {/* 名前は外のボタンが持つので、画像は読み上げない（二重に読まれるため。第2期 A17） */}
          <img src={image.imageUrl} width={image.width} height={image.height} alt="" />
          <span className="card__cta" aria-hidden="true">
            押すとコピー
          </span>
          <CopyStamp shot={shot} onDone={() => setShot(0)} />
        </button>
      </div>

      <div className="detail__side">
        <p className="eyebrow">
          {/* ギャラリーから来たときは履歴で戻る。絞り込みと見ていた位置がそのまま残る */}
          <Link
            href={(backToGallery ?? "/") as "/"}
            className="detail__back"
            onClick={(e) => {
              if (backToGallery) {
                e.preventDefault();
                history.back();
              }
            }}
          >
            ← ギャラリー
          </Link>
          {/* PR の画像から直接来た人に、ここが何のサイトかを伝える（第2期 N6） */}
          <span className="detail__site">
            lgtmkit は、PR に貼る LGTM 画像を押すだけでコピーできるサイトです。<Link href="/create">自分で作る</Link>こともできます。
          </span>
        </p>
        <h1 className="page-title">{image.caption}</h1>
        {/* D6: 文字だけだとどの画像か区別できないので、元の作品名と作者を添える */}
        {image.credit ? (
          <p className="detail__sub">
            {image.credit.title || "無題"}
            {image.credit.creator ? ` — ${image.credit.creator}` : ""}
          </p>
        ) : image.uploader?.name ? (
          <p className="detail__sub">投稿: {image.uploader.name}</p>
        ) : null}

        {unreviewed ? (
          // 限定公開（確認待ち）。投稿者が PR に貼った画像から来た人向け。お気に入りはギャラリーに出るものだけ
          <p className="detail__note">確認前の画像です。ギャラリーには出ず、リンクを知っている人だけが見られます。</p>
        ) : (
          <div className="detail__actions">
            <FavoriteButton image={image} variant="detail" />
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
                  aria-label={`${f.label} をコピー`}
                  onClick={() => copy(f.value, f.label, f.key)}
                >
                  {/* 2つの文言を重ねて置き、広い方の幅に合わせる（押しても横の欄が動かない） */}
                  <span className="snippet__copy-label" data-show={copied !== f.key || undefined}>
                    コピー
                  </span>
                  <span className="snippet__copy-label" data-show={copied === f.key || undefined}>
                    <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden="true">
                      <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    コピー済み
                  </span>
                </button>
              </div>
            </li>
          ))}
        </ul>

        {c && (
          <section className="credit-block" aria-labelledby="credit-title">
            <h2 id="credit-title" className="section-title">
              元の写真
            </h2>
            <dl className="credit">
              <dt>作品</dt>
              <dd>{c.sourceUrl ? <a href={c.sourceUrl} rel="noopener">{c.title || "無題"}</a> : c.title || "無題"}</dd>
              <dt>作者</dt>
              <dd>{c.creatorUrl ? <a href={c.creatorUrl} rel="noopener">{c.creator}</a> : c.creator || "不明"}</dd>
              <dt>ライセンス</dt>
              <dd>{c.licenseUrl ? <a href={c.licenseUrl} rel="noopener">{c.license}</a> : c.license}</dd>
              <dt>変更</dt>
              <dd>800×500 に切り抜き、明るさを下げて「{image.caption}」の文字を加えました</dd>
            </dl>
          </section>
        )}

        {image.uploader && (
          <section className="credit-block" aria-labelledby="credit-title">
            <h2 id="credit-title" className="section-title">
              投稿
            </h2>
            <dl className="credit">
              <dt>投稿者</dt>
              <dd>{image.uploader.name ?? "不明"}</dd>
              <dt>変更</dt>
              <dd>800×500 に切り抜き、明るさを下げて「{image.caption}」の文字を加えました</dd>
            </dl>
          </section>
        )}

        <p className="detail__foot">
          {/* コピーしたら、この画面の数も 1 足す（サーバーでは数えている。第2期 N17） */}
          <span>{image.copyCount + copiedHere}回コピーされました</span>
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
            {reported ? "報告済み" : "問題を報告"}
          </button>
        </p>
        {reporting && !reported && (
          <fieldset className="report" id="report" ref={reportRef}>
            <legend>報告の理由</legend>
            {REASONS.map((r) => (
              <label key={r} className="report__item">
                <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
                <span>{r}</span>
              </label>
            ))}
            {reason === "その他" && (
              <textarea
                className="report__note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                rows={3}
                placeholder="どんな問題か、短く教えてください（200字まで）"
                aria-label="報告の中身"
              />
            )}
            <div className="report__actions">
              <button type="button" className="btn btn--small" onClick={report}>
                報告する
              </button>
              <button
                type="button"
                className="linkish"
                onClick={() => {
                  setReporting(false);
                  requestAnimationFrame(() => document.getElementById("report-toggle")?.focus());
                }}
              >
                やめる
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
            ほかの画像
          </h2>
          <Link href="/" className="linkish">
            ギャラリーをすべて見る
          </Link>
        </div>
        <div className="grid">
          {others.map((img) => (
            <ImageCard key={img.id} image={img} />
          ))}
        </div>
      </section>
    )}
    </>
  );
}

