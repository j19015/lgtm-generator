import { Link, useRouter, useShared } from "@void/react";
import { useEffect, useRef, useState } from "react";
import { signOut } from "../components/auth";
import { SignInButton } from "../components/SignInButton";
import { errorText, responseError } from "../components/errors";
import { copyMarkdown, toast } from "../components/clipboard";
import { StatusBadge } from "../components/StatusBadge";
import { langHeaders, localePath, useLang, useT } from "../components/i18n";
import type { Props } from "./me.server";
import { jstDate, jstDateEn } from "../src/jst";
import { REJECT_LABELS } from "../src/reject-reasons";

// 前に「自分の投稿」を開いたときの状態（画像 ID → 状態）。変わった行に「更新」の印を付ける（第2期 U15）。
// 確認の結果を知らせる手段（メールなど）が無いので、開いたときに何が変わったかを分かるようにする
const SEEN_KEY = "lgtm:me-seen";
function readSeen(key: string): Record<string, string> | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return v && typeof v === "object" ? (v as Record<string, string>) : null;
  } catch {
    return null;
  }
}

// 投稿からの日数（日本時間の日付で数える）
function daysSince(iso: string, now = Date.now()): number {
  const day = (t: number) => Math.floor((t + 9 * 3600_000) / 86_400_000);
  return Math.max(0, day(now) - day(new Date(iso).getTime()));
}

export default function Me(props: Props) {
  if (!props.signedIn) return <SignInFirst />;
  return <Mine images={props.images} />;
}

function SignInFirst() {
  const lang = useLang();
  const t = useT();
  return (
    <div className="gate">
      <h1 className="page-title">{t("自分の投稿", "My uploads")}</h1>
      <p className="lede">{t("自分の投稿を見るには、GitHub でログインしてください。", "Sign in with GitHub to see your uploads.")}</p>
      <div className="gate__actions">
        <SignInButton className="btn btn--ink" next="/me">
          {t("GitHub でログイン", "Sign in with GitHub")}
        </SignInButton>
        <Link href={localePath(lang, "/upload")} className="btn btn--line">
          {t("投稿について", "About uploading")}
        </Link>
      </div>
    </div>
  );
}

function Mine({ images }: { images: Props["images"] }) {
  const { viewer } = useShared();
  const [list, setList] = useState(images);
  // M6: 消す前の確かめ。ブラウザの確認窓ではなく、その場で「本当に消す」に変える
  const [confirming, setConfirming] = useState<string | null>(null);
  const router = useRouter();
  const lang = useLang();
  const t = useT();
  // 投稿日。英語のページでは「Dec 16, 2026」の形にする
  const dateOf = (iso: string) => (lang === "en" ? jstDateEn(iso) : jstDate(iso));
  // 前に開いたときから状態が変わった行（開いた後に読む。サーバーの描画とずらさないため）
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set());
  // 経過日数も、開いた後に数える（サーバーとブラウザで日付をまたぐと、描画がずれるため）
  const [now, setNow] = useState<number | null>(null);
  // 決めるのは開いたときに一度だけ（読み直しで配列が替わっても、印を消さない）。鍵は人ごとに分ける
  const decided = useRef(false);
  useEffect(() => {
    setNow(Date.now());
    if (decided.current || !viewer?.id) return;
    decided.current = true;
    const key = `${SEEN_KEY}:${viewer.id}`;
    const seen = readSeen(key);
    if (seen) setChanged(new Set(images.filter((i) => seen[i.id] && seen[i.id] !== i.status).map((i) => i.id)));
    try {
      localStorage.setItem(key, JSON.stringify(Object.fromEntries(images.map((i) => [i.id, i.status]))));
    } catch {
      // 保存できないブラウザでは印を出さないだけ
    }
  }, [images, viewer?.id]);

  // 確かめの部分が消えるとフォーカスが失われるので、描き直した後に移す先を決める
  function focusLater(id: string) {
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  function cancel(id: string) {
    setConfirming(null);
    focusLater(`del-${id}`);
  }

  async function remove(id: string) {
    setConfirming(null);
    // 通信が切れたときも、ログインが切れたときも、理由を出して「消す」へ戻す（第2期 U14）
    let res: Response;
    try {
      res = await fetch(`/api/uploads/${id}`, { method: "DELETE", headers: langHeaders() });
    } catch (err) {
      toast(errorText(err, t("消せませんでした", "Couldn’t delete")), "error");
      focusLater(`del-${id}`);
      return;
    }
    if (res.ok) {
      // 次の行の「消す」へ。最後の行なら見出しへ
      const deletable = list.filter((i) => i.status !== "rejected");
      const at = deletable.findIndex((i) => i.id === id);
      const next = deletable[at + 1] ?? deletable[at - 1];
      focusLater(next ? `del-${next.id}` : "mine-title");
      setList((l) => l.filter((i) => i.id !== id));
      // 先読みしておいたページ（一覧・自分の投稿など）を捨てる。古い一覧を見せないため
      router.flushAll();
      toast(t("消しました", "Deleted"));
    } else {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      toast(responseError(res, data).message || t("消せませんでした", "Couldn’t delete"), "error");
      focusLater(`del-${id}`);
    }
  }

  function renderRow(img: (typeof list)[number]) {
    return (
      <li key={img.id} className="row">
        {img.status === "rejected" ? (
          <div className="row__ph" aria-hidden="true" />
        ) : (
          <img src={img.imageUrl} width={img.width} height={img.height} alt={img.caption} loading="lazy" />
        )}
        <div className="row__body">
          <p className="row__title">
            <StatusBadge status={img.status} shareable={img.shareable} />
            {changed.has(img.id) && <span className="badge badge--new">{t("更新", "Updated")}</span>}
            {/* 共有中（確認前でも PR に貼れる）の行も、PR を見る人が開く詳細ページへリンクする（第2期 U24） */}
            {img.shareable ? <Link href={localePath(lang, `/p/${img.id}`)}>{img.caption}</Link> : <span>{img.caption}</span>}
          </p>
          <p className="row__meta">
            {t(`${dateOf(img.createdAt)} 投稿`, `Uploaded ${dateOf(img.createdAt)}`)}
            {img.status === "pending" &&
              now !== null &&
              (daysSince(img.createdAt, now) === 0
                ? t(" · 今日の投稿", " · Uploaded today")
                : t(` · 投稿から ${daysSince(img.createdAt, now)} 日`, ` · ${daysSince(img.createdAt, now)} days since upload`))}
            {img.status === "published" && t(` · ${img.copyCount}回コピー`, ` · Copied ${img.copyCount} ${img.copyCount === 1 ? "time" : "times"}`)}
          </p>
          {/* 確認前でも、自動チェックで気になる点が無かったものは本人が PR に貼れる（限定公開。src/present.ts の linkShareable） */}
          {img.status === "pending" &&
            (img.shareable ? (
              <p className="row__note">
                {t(
                  "確認前でも、コピーして PR に貼れます。ギャラリーに出るのは確認が済んでからです。",
                  "You can copy it into a PR now, before review. It appears in the gallery after review.",
                )}
              </p>
            ) : (
              // 共有できない理由を書く（同じ「確認待ち」でも、片方だけ貼れる理由が分からなかった。第2期 U12）
              <p className="row__note">
                {t(
                  "自動チェックで確かめたい点があったため、確認が済むまで本人にだけ表示しています。確認が済むと、PR に貼れるようになります。",
                  "The automatic check found something we want to look at, so only you can see it until review. After review, you can paste it into PRs.",
                )}
              </p>
            ))}
          {img.status === "pending" && !img.listed && (
            <p className="row__note">{t("ギャラリーには出さない設定です。確認が済むと、リンクを知っている人だけが使えます。", "You chose not to show it in the gallery. After review, only people with the link can use it.")}</p>
          )}
          {img.status === "unlisted" && (
            <p className="row__note">{t("ギャラリーには出さず、リンクを知っている人だけが使えます。", "It’s not in the gallery; only people with the link can use it.")}</p>
          )}
          {/* 断った経緯ごとに文を分ける（自動チェック・運営者の確認・公開後の報告。第2期 U20） */}
          {img.status === "rejected" && (
            <p className="row__note">
              {img.autoBlocked
                ? t("自動チェックで、規約に合わない可能性が高いと判断したため、受け付けませんでした。", "The automatic check found it likely breaks the terms, so we didn’t accept it.")
                : img.rejectReason === "reported"
                  ? t(`${REJECT_LABELS.reported.ja}。`, `${REJECT_LABELS.reported.en}.`)
                  : img.rejectReason
                    ? t(`公開を見送りました。理由: ${REJECT_LABELS[img.rejectReason].ja}。`, `We didn’t publish it. Reason: ${REJECT_LABELS[img.rejectReason].en}.`)
                    : t("規約に合わないため、公開を見送りました。", "We didn’t publish it because it doesn’t meet our terms.")}
            </p>
          )}
          {img.status === "hidden" && <p className="row__note">{t("報告を受けたため、確認のあいだ非公開にしています。", "It was reported, so it’s hidden while we review it.")}</p>}
        </div>
        <div className="row__actions">
          {img.shareable && (
            <button
              type="button"
              className="btn btn--small"
              onClick={() => copyMarkdown(img, { remember: img.status === "published" })}
              // 最近の列はギャラリーのものだけ（限定公開・リンクで共有は残さない）
              // どの行のボタンか読み上げで分かるよう、文字と投稿日を入れる（第2期 U23）
              aria-label={t(`${img.caption}（${dateOf(img.createdAt)}）の Markdown をコピー`, `Copy Markdown for ${img.caption} (${dateOf(img.createdAt)})`)}
            >
              {t("コピー", "Copy")}
            </button>
          )}
          {img.status !== "rejected" &&
            (confirming === img.id ? (
              <span className="row__confirm" role="group" aria-label={t("消すか確かめる", "Confirm delete")} aria-describedby={`confirm-${img.id}`}>
                <span id={`confirm-${img.id}`} className="row__confirm-text">
                  {/* 貼られた画像は消すと PR でも表示されなくなる（第2期 U13） */}
                  {img.shareable ? t("貼った PR でも表示されなくなります。元に戻せません。", "It will also disappear from PRs where you pasted it. This can’t be undone.") : t("元に戻せません。", "This can’t be undone.")}
                </span>
                <button type="button" className="linkish linkish--danger" onClick={() => remove(img.id)}>
                  {t("本当に消す", "Delete")}
                </button>
                <button type="button" className="linkish" onClick={() => cancel(img.id)} autoFocus>
                  {t("やめる", "Cancel")}
                </button>
              </span>
            ) : (
              <button
                type="button"
                id={`del-${img.id}`}
                className="linkish"
                onClick={() => setConfirming(img.id)}
                aria-label={t(`${img.caption}（${dateOf(img.createdAt)}）を消す`, `Delete ${img.caption} (${dateOf(img.createdAt)})`)}
              >
                {t("消す", "Delete")}
              </button>
            ))}
        </div>
      </li>
    );
  }

  // M3: 見送りになった投稿は、審査の記録として残すので消せない。一覧の下に畳んでおく
  const active = list.filter((i) => i.status !== "rejected");
  const rejected = list.filter((i) => i.status === "rejected");

  return (
    <div className="mine">
      <div className="mine__head">
        <div>
          <h1 id="mine-title" className="page-title" tabIndex={-1}>
            {t("自分の投稿", "My uploads")}
          </h1>
          <p className="lede">{t(`${viewer?.name} としてログインしています。`, `Signed in as ${viewer?.name}.`)}</p>
        </div>
        <div className="gate__actions">
          <Link href={localePath(lang, "/upload")} className="btn btn--ink">
            {t("投稿する", "Upload")}
          </Link>
          <button type="button" className="btn btn--line" onClick={signOut}>
            {t("ログアウト", "Sign out")}
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>{t("まだ投稿がありません。", "No uploads yet.")}</p>
          <Link href={localePath(lang, "/upload")} className="btn btn--line">
            {t("最初の1枚を投稿する", "Upload your first image")}
          </Link>
        </div>
      ) : (
        <>
          {active.length > 0 && <ul className="rows">{active.map(renderRow)}</ul>}
          {rejected.length > 0 && (
            <details className="mine__rejected">
              <summary>{t(`公開を見送った投稿（${rejected.length}件）`, `Declined uploads (${rejected.length})`)}</summary>
              <ul className="rows">{rejected.map(renderRow)}</ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

