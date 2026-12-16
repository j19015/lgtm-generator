import { Link, useRouter } from "@void/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "../components/clipboard";
import { StatusBadge } from "../components/StatusBadge";
import { type Moderation, reasonLabel } from "../src/moderation-labels";
import type { Props } from "./admin.server";
import "./admin-topic.css";
import { jstDateTime } from "../src/jst";
import { REJECT_LABELS, REJECT_REASONS, type RejectReason } from "../src/reject-reasons";

type Action = "approve" | "reject" | "hide" | "restore" | "delete" | "block" | "unblock";

const DONE: Record<Action, string> = {
  block: "この人の投稿を止めました",
  unblock: "この人の投稿を受け付けるようにしました",
  approve: "公開しました",
  reject: "見送りました",
  hide: "非公開にしました",
  restore: "公開に戻しました",
  delete: "消しました",
};

// 自動チェックの結果。要注意の理由と、その確率を出す
function AiNote({ ai }: { ai: Moderation | null }) {
  if (!ai) return <p className="ai ai--none">自動チェックなし</p>;
  if (ai.status === "error") return <p className="ai ai--error">自動チェックに失敗しました。よく見てください。</p>;
  if (ai.status === "ok") return <p className="ai ai--ok">自動チェックで気になる点はありません</p>;
  return (
    <p className="ai ai--flagged">
      <span className="ai__title">要注意</span>
      {ai.reasons.map((r) => {
        const score = r.startsWith("kind:") ? null : ai.scores[r as keyof typeof ai.scores];
        return (
          <span key={r} className="ai__reason">
            {reasonLabel(r)}
            {score != null && <span className="ai__score">{Math.round(score * 100)}%</span>}
          </span>
        );
      })}
    </p>
  );
}

// 見送りも画像のファイルを消す。戻せないことと、投稿者にどう見えるかを分けて書く
const CONFIRM: Record<"reject" | "delete", { text: string; yes: string }> = {
  reject: { text: "画像は削除され、投稿者には「見送り」と出ます。戻せません。", yes: "見送って削除する" },
  delete: { text: "画像を削除します。戻せません。", yes: "削除する" },
};

// 投稿者のこれまでの扱いと、投稿を止める操作（第2期 U18）。規約の「繰り返した人は投稿できなくすることがある」のため
function UploaderLine({
  stats,
  busy,
  onToggle,
}: {
  stats: { published: number; rejected: number; blocked: boolean } | null;
  busy: boolean;
  onToggle: (block: boolean) => void;
}) {
  if (!stats) return null;
  return (
    <p className="row__meta">
      この人の投稿: 公開 {stats.published}・見送り {stats.rejected}
      {stats.blocked && <span className="badge badge--rejected admin__blocked">投稿を止めています</span>}{" "}
      <button type="button" className="linkish" disabled={busy} onClick={() => onToggle(!stats.blocked)}>
        {stats.blocked ? "投稿を受け付ける" : "この人の投稿を止める"}
      </button>
    </p>
  );
}

// 見送るときの理由（第2期 U20）。投稿者の「自分の投稿」に出す
function ReasonPicker({ id, value, onChange }: { id: string; value: RejectReason; onChange: (r: RejectReason) => void }) {
  return (
    <label className="admin__reason">
      <span>理由</span>
      <select id={`reason-${id}`} value={value} onChange={(e) => onChange(e.target.value as RejectReason)}>
        {REJECT_REASONS.map((r) => (
          <option key={r} value={r}>
            {REJECT_LABELS[r].ja}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Admin({ pending, flagged, topic, autoBlocked, pendingTotal, flaggedTotal }: Props) {
  // 見送りの理由（行ごと）
  const [reasons, setReasons] = useState<Record<string, RejectReason>>({});
  const reasonOf = (id: string) => reasons[id] ?? "other";
  // 投稿を止めた・やめた投稿者（読み込み直すまで、この画面の中で札を替える）
  const [blockedNow, setBlockedNow] = useState<Record<string, boolean>>({});
  const withBlocked = (img: { uploaderStats: { published: number; rejected: number; blocked: boolean } | null; uploaderId: string | null }) =>
    img.uploaderStats && img.uploaderId && blockedNow[img.uploaderId] !== undefined ? { ...img.uploaderStats, blocked: blockedNow[img.uploaderId] } : img.uploaderStats;
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const router = useRouter();
  // M6: 戻せない操作（見送り・削除）は、ブラウザの確認窓ではなく、その場で確かめる
  const [confirming, setConfirming] = useState<{ id: string; action: "reject" | "delete" } | null>(null);

  // 操作の後にフォーカスを移す先（行が消えたり、確かめる欄が閉じたりするとフォーカスが失われるため）。
  // 描き直しが終わってから移すよう、gone と busy が変わった後の effect で移す
  const focusAfter = useRef<string | null>(null);
  useEffect(() => {
    if (busy || !focusAfter.current) return;
    const el = document.querySelector<HTMLElement>(focusAfter.current);
    focusAfter.current = null;
    el?.focus();
  }, [gone, busy]);

  async function act(id: string, action: Action, uploaderId?: string | null, listed = true) {
    setConfirming(null);
    // 投稿者を止める・やめるは、行を消さない
    if (action === "block" || action === "unblock") {
      setBusy(id);
      try {
        const res = await fetch(`/api/admin/images/${id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        if (!res.ok) throw new Error();
        if (uploaderId) setBlockedNow((m) => ({ ...m, [uploaderId]: action === "block" }));
        toast(DONE[action]);
      } catch {
        toast("できませんでした", "error");
      } finally {
        setBusy(null);
      }
      return;
    }
    // 同じ欄の次の行（無ければ前の行）の最初のボタン。どちらも無ければ欄の見出し
    const inPending = pending.some((p) => p.id === id);
    const inTopic = topic.some((p) => p.id === id);
    const rows: { id: string }[] = (inPending ? pending : inTopic ? topic : flagged).filter((p) => !gone.has(p.id));
    const at = rows.findIndex((p) => p.id === id);
    const near = rows[at + 1] ?? rows[at - 1];
    const next = near ? `#row-${near.id} .row__actions button` : inPending ? "#pending-title" : inTopic ? "#topic-title" : "#flagged-title";
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/images/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "reject" ? { action, reason: reasonOf(id) } : { action }),
      });
      if (!res.ok) throw new Error();
      focusAfter.current = next;
      setGone((s) => new Set(s).add(id));
      // 先読みしておいたページ（一覧・自分の投稿など）を捨てる。古い一覧を見せないため
      router.flushAll();
      toast(action === "approve" && !listed ? "確認済みにしました（リンクだけで共有）" : DONE[action]);
    } catch {
      // 確かめる欄は閉じたので、押したボタンの元の場所へ戻す
      focusAfter.current = action === "reject" || action === "delete" ? `#${action}-${id}` : `#row-${id} .row__actions button`;
      toast("できませんでした", "error");
    } finally {
      setBusy(null);
    }
  }

  const waiting = pending.filter((p) => !gone.has(p.id));
  const reported = flagged.filter((p) => !gone.has(p.id));
  const topicHidden = topic.filter((p) => !gone.has(p.id));

  return (
    <div className="mine">
      <div>
        <h1 className="page-title">審査</h1>
        <p className="lede">
          投稿は Workers AI で自動チェックしてから並べています。明らかに規約に反するものは保存せずに断っています（この7日で{autoBlocked}件）。
        </p>
      </div>

      <section aria-labelledby="pending-title">
        <h2 id="pending-title" className="section-title" tabIndex={-1}>
          確認待ち <span className="count">{waiting.length}</span>
          {pendingTotal > pending.length && <span className="count">（全 {pendingTotal} 件のうち {pending.length} 件を表示）</span>}
        </h2>
        {waiting.length === 0 ? (
          <p className="status">確認待ちの投稿はありません。</p>
        ) : (
          <ul className="rows">
            {waiting.map((img) => (
              <li key={img.id} id={`row-${img.id}`} className="row row--review">
                {/* M8: 顔やナンバーを確かめられるよう、原寸を別のタブで開ける */}
                <a href={img.imageUrl} target="_blank" rel="noopener" className="row__zoom" aria-label={`「${img.caption}」を原寸で開く（新しいタブ）`}>
                  <img src={img.imageUrl} width={img.width} height={img.height} alt={img.caption} />
                </a>
                <div className="row__body">
                  <p className="row__title">
                    <span>{img.caption}</span>
                  </p>
                  <p className="row__meta">
                    {img.uploaderName ?? "不明"} · {jstDateTime(img.createdAt)}
                    {/* 確認前でも自動チェックが通ったものは、URL を知る人には見えている（PR に貼られているかもしれない。第2期 U16） */}
                    {img.shareable && " · リンクで共有中"}
                  </p>
                  <UploaderLine stats={withBlocked(img)} busy={busy === img.id} onToggle={(b) => act(img.id, b ? "block" : "unblock", img.uploaderId)} />
                  {!img.listed && <p className="row__note">投稿者はギャラリーに出さないことを選んでいます。確認が済むと、リンクを知る人だけが使えます。</p>}
                  <AiNote ai={img.ai} />
                  <p className="row__note">本人の写真か、人の顔・キャラクター・ロゴ・個人情報が写っていないかを見てください。</p>
                </div>
                <div className="row__actions">
                  <button type="button" className="btn btn--ink btn--small" disabled={busy === img.id} onClick={() => act(img.id, "approve", null, img.listed)}>
                    {img.listed ? "公開する" : "確認済みにする"}
                  </button>
                  {confirming?.id === img.id && confirming.action === "reject" ? (
                    <span className="row__confirm" role="group" aria-label="確かめる" aria-describedby={`confirm-${img.id}`}>
                      <span id={`confirm-${img.id}`} className="row__confirm-text">
                        {CONFIRM.reject.text}
                        {img.shareable && "リンクで共有中なので、貼られた PR でも表示されなくなります。"}
                      </span>
                      <ReasonPicker id={img.id} value={reasonOf(img.id)} onChange={(v) => setReasons((m) => ({ ...m, [img.id]: v }))} />
                      <button type="button" className="linkish linkish--danger" disabled={busy === img.id} onClick={() => act(img.id, "reject")}>
                        {CONFIRM.reject.yes}
                      </button>
                      {/* 2 回押しで消えないよう、フォーカスは戻せる方に置く */}
                      <button
                        type="button"
                        className="linkish"
                        autoFocus
                        onClick={() => {
                          setConfirming(null);
                          requestAnimationFrame(() => document.getElementById(`reject-${img.id}`)?.focus());
                        }}
                      >
                        やめる
                      </button>
                    </span>
                  ) : (
                    <button type="button" id={`reject-${img.id}`} className="linkish" disabled={busy === img.id} onClick={() => setConfirming({ id: img.id, action: "reject" })}>
                      見送って削除
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="flagged-title">
        <h2 id="flagged-title" className="section-title" tabIndex={-1}>
          報告があったもの <span className="count">{reported.length}</span>
          {flaggedTotal > flagged.length && <span className="count">（全 {flaggedTotal} 件のうち {flagged.length} 件を表示）</span>}
        </h2>
        {reported.length === 0 ? (
          <p className="status">報告はありません。</p>
        ) : (
          <ul className="rows">
            {reported.map((img) => (
              <li key={img.id} id={`row-${img.id}`} className="row row--review">
                {/* M8: 顔やナンバーを確かめられるよう、原寸を別のタブで開ける */}
                <a href={img.imageUrl} target="_blank" rel="noopener" className="row__zoom" aria-label={`「${img.caption}」を原寸で開く（新しいタブ）`}>
                  <img src={img.imageUrl} width={img.width} height={img.height} alt={img.caption} />
                </a>
                <div className="row__body">
                  <p className="row__title">
                    <StatusBadge status={img.status} />
                    <Link href={`/p/${img.id}`}>{img.caption}</Link>
                  </p>
                  <p className="row__meta">
                    報告{img.reportCount}件 · {img.source === "upload" ? `投稿: ${img.uploaderName ?? "不明"}` : "Wikimedia Commons"}
                  </p>
                  {img.source === "upload" && (
                    <UploaderLine stats={withBlocked(img)} busy={busy === img.id} onToggle={(b) => act(img.id, b ? "block" : "unblock", img.uploaderId)} />
                  )}
                  {img.source === "upload" && <AiNote ai={img.ai} />}
                  {img.reasons.length > 0 && (
                    <ul className="row__reasons">
                      {img.reasons.slice(0, 5).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="row__actions">
                  {img.status === "hidden" && img.neverReviewed ? (
                    // 確認前のまま報告で隠れた投稿。戻して読み込み直してから公開する 3 手を、1 手にする（第2期 U17）
                    <>
                      <button type="button" className="btn btn--ink btn--small" disabled={busy === img.id} onClick={() => act(img.id, "approve", null, img.listed)}>
                        {img.listed ? "確かめて公開する" : "確かめて確認済みにする"}
                      </button>
                      {confirming?.id === img.id && confirming.action === "reject" ? (
                        <span className="row__confirm" role="group" aria-label="確かめる" aria-describedby={`confirm-${img.id}`}>
                          <span id={`confirm-${img.id}`} className="row__confirm-text">
                            {CONFIRM.reject.text}
                          </span>
                          <ReasonPicker id={img.id} value={reasonOf(img.id)} onChange={(v) => setReasons((m) => ({ ...m, [img.id]: v }))} />
                          <button type="button" className="linkish linkish--danger" disabled={busy === img.id} onClick={() => act(img.id, "reject")}>
                            {CONFIRM.reject.yes}
                          </button>
                          <button
                            type="button"
                            className="linkish"
                            autoFocus
                            onClick={() => {
                              setConfirming(null);
                              requestAnimationFrame(() => document.getElementById(`reject-${img.id}`)?.focus());
                            }}
                          >
                            やめる
                          </button>
                        </span>
                      ) : (
                        <button type="button" id={`reject-${img.id}`} className="linkish" disabled={busy === img.id} onClick={() => setConfirming({ id: img.id, action: "reject" })}>
                          見送って削除
                        </button>
                      )}
                      {/* 戻すと、自動チェックが通っていればまたリンクで見られる状態になる。そのことをボタンに書く */}
                      <button type="button" className="linkish" disabled={busy === img.id} onClick={() => act(img.id, "restore")}>
                        確認待ちに戻す（リンク共有も再開）
                      </button>
                    </>
                  ) : img.status === "hidden" ? (
                    <button type="button" className="btn btn--small" disabled={busy === img.id} onClick={() => act(img.id, "restore")}>
                      公開に戻す
                    </button>
                  ) : (
                    <button type="button" className="btn btn--small" disabled={busy === img.id} onClick={() => act(img.id, "hide")}>
                      非公開にする
                    </button>
                  )}
                  {confirming?.id === img.id && confirming.action === "delete" ? (
                    <span className="row__confirm" role="group" aria-label="確かめる" aria-describedby={`confirm-${img.id}`}>
                      <span id={`confirm-${img.id}`} className="row__confirm-text">{CONFIRM.delete.text}</span>
                      <button type="button" className="linkish linkish--danger" disabled={busy === img.id} onClick={() => act(img.id, "delete")}>
                        {CONFIRM.delete.yes}
                      </button>
                      {/* 2 回押しで消えないよう、フォーカスは戻せる方に置く */}
                      <button
                        type="button"
                        className="linkish"
                        autoFocus
                        onClick={() => {
                          setConfirming(null);
                          requestAnimationFrame(() => document.getElementById(`delete-${img.id}`)?.focus());
                        }}
                      >
                        やめる
                      </button>
                    </span>
                  ) : (
                    <button type="button" id={`delete-${img.id}`} className="linkish" disabled={busy === img.id} onClick={() => setConfirming({ id: img.id, action: "delete" })}>
                      消す
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 自動で集めた写真のうち、題材が LGTM に向かないとして隠したもの（src/photo-topics.ts）。
          人が確かめる必要はないので、件数はナビに数えず、畳んでおく。誤って外したものだけ戻す */}
      {topic.length > 0 && (
        <section aria-labelledby="topic-title">
          <details className="topic">
            <summary>
              <h2 id="topic-title" className="section-title" tabIndex={-1}>
                題材で外したもの <span className="count">{topicHidden.length}</span>
              </h2>
            </summary>
            <p className="status">自動で集めた写真のうち、LGTM に向かない題材としてギャラリーから外したものです。確認は要りません。誤って外したものだけ戻してください。</p>
            {topicHidden.length === 0 && <p className="status">すべて戻しました。</p>}
            <ul className="rows">
              {topicHidden.map((img) => (
                <li key={img.id} id={`row-${img.id}`} className="row row--review">
                  <a href={img.imageUrl} target="_blank" rel="noopener" className="row__zoom" aria-label={`「${img.caption}」を原寸で開く（新しいタブ）`}>
                    <img src={img.imageUrl} width={img.width} height={img.height} alt={img.caption} loading="lazy" />
                  </a>
                  <div className="row__body">
                    <p className="row__title">
                      <StatusBadge status={img.status} />
                      <Link href={`/p/${img.id}`}>{img.caption}</Link>
                    </p>
                    <p className="row__meta">{img.sourceTitle ?? "Wikimedia Commons"}</p>
                  </div>
                  <div className="row__actions">
                    <button type="button" className="btn btn--small" disabled={busy === img.id} onClick={() => act(img.id, "restore")}>
                      公開に戻す
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}
    </div>
  );
}
