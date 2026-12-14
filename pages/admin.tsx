import { Link } from "@void/react";
import { useState } from "react";
import { toast } from "../components/clipboard";
import { StatusBadge } from "../components/StatusBadge";
import type { Props } from "./admin.server";

type Action = "approve" | "reject" | "hide" | "restore" | "delete";

const DONE: Record<Action, string> = {
  approve: "公開しました",
  reject: "見送りました",
  hide: "非公開にしました",
  restore: "公開に戻しました",
  delete: "消しました",
};

export default function Admin({ pending, flagged }: Props) {
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  async function act(id: string, action: Action) {
    if ((action === "reject" || action === "delete") && !window.confirm("画像を消します。元に戻せません。")) return;
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/images/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error();
      setGone((s) => new Set(s).add(id));
      toast(DONE[action]);
    } catch {
      toast("できませんでした", "error");
    } finally {
      setBusy(null);
    }
  }

  const waiting = pending.filter((p) => !gone.has(p.id));
  const reported = flagged.filter((p) => !gone.has(p.id));

  return (
    <div className="mine">
      <h1 className="page-title">審査</h1>

      <section aria-labelledby="pending-title">
        <h2 id="pending-title" className="section-title">
          確認待ち <span className="count">{waiting.length}</span>
        </h2>
        {waiting.length === 0 ? (
          <p className="status">確認待ちの投稿はありません。</p>
        ) : (
          <ul className="rows">
            {waiting.map((img) => (
              <li key={img.id} className="row row--review">
                <img src={img.imageUrl} width={img.width} height={img.height} alt={img.caption} />
                <div className="row__body">
                  <p className="row__title">
                    <span>{img.caption}</span>
                  </p>
                  <p className="row__meta">
                    {img.uploaderName ?? "不明"} · {img.createdAt.slice(0, 16).replace("T", " ")} UTC
                  </p>
                  <p className="row__note">本人の写真か、人の顔・キャラクター・ロゴ・個人情報が写っていないかを見てください。</p>
                </div>
                <div className="row__actions">
                  <button type="button" className="btn btn--ink btn--small" disabled={busy === img.id} onClick={() => act(img.id, "approve")}>
                    公開する
                  </button>
                  <button type="button" className="linkish" disabled={busy === img.id} onClick={() => act(img.id, "reject")}>
                    見送る
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="flagged-title">
        <h2 id="flagged-title" className="section-title">
          報告があったもの <span className="count">{reported.length}</span>
        </h2>
        {reported.length === 0 ? (
          <p className="status">報告はありません。</p>
        ) : (
          <ul className="rows">
            {reported.map((img) => (
              <li key={img.id} className="row row--review">
                <img src={img.imageUrl} width={img.width} height={img.height} alt={img.caption} />
                <div className="row__body">
                  <p className="row__title">
                    <StatusBadge status={img.status} />
                    <Link href={`/p/${img.id}`}>{img.caption}</Link>
                  </p>
                  <p className="row__meta">
                    報告 {img.reportCount} 件 · {img.source === "upload" ? `投稿: ${img.uploaderName ?? "不明"}` : "Wikimedia Commons"}
                  </p>
                  {img.reasons.length > 0 && (
                    <ul className="row__reasons">
                      {img.reasons.slice(0, 5).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="row__actions">
                  {img.status === "hidden" ? (
                    <button type="button" className="btn btn--small" disabled={busy === img.id} onClick={() => act(img.id, "restore")}>
                      公開に戻す
                    </button>
                  ) : (
                    <button type="button" className="btn btn--small" disabled={busy === img.id} onClick={() => act(img.id, "hide")}>
                      非公開にする
                    </button>
                  )}
                  <button type="button" className="linkish" disabled={busy === img.id} onClick={() => act(img.id, "delete")}>
                    消す
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
