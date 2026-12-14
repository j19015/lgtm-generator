import { Link, useRouter, useShared } from "@void/react";
import { useState } from "react";
import { signOut } from "../components/auth";
import { copyMarkdown, toast } from "../components/clipboard";
import { StatusBadge } from "../components/StatusBadge";
import type { Props } from "./me.server";
import { jstDate } from "../src/jst";

export default function Me({ images }: Props) {
  const { viewer } = useShared();
  const [list, setList] = useState(images);
  const router = useRouter();

  async function remove(id: string) {
    if (!window.confirm("この画像を消しますか？ 元に戻せません。")) return;
    const res = await fetch(`/api/uploads/${id}`, { method: "DELETE" });
    if (res.ok) {
      setList((l) => l.filter((i) => i.id !== id));
      // 先読みしておいたページ（一覧・自分の投稿など）を捨てる。古い一覧を見せないため
      router.flushAll();
      toast("消しました");
    } else {
      toast("消せませんでした", "error");
    }
  }

  return (
    <div className="mine">
      <div className="mine__head">
        <div>
          <h1 className="page-title">自分の投稿</h1>
          <p className="lede">{viewer?.name} としてログインしています。</p>
        </div>
        <div className="gate__actions">
          <Link href="/upload" className="btn btn--ink">
            投稿する
          </Link>
          <button type="button" className="btn btn--line" onClick={signOut}>
            ログアウト
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>まだ投稿がありません。</p>
          <Link href="/upload" className="btn btn--line">
            最初の1枚を投稿する
          </Link>
        </div>
      ) : (
        <ul className="rows">
          {list.map((img) => (
            <li key={img.id} className="row">
              {img.status === "rejected" ? (
                <div className="row__ph" aria-hidden="true" />
              ) : (
                <img src={img.imageUrl} width={img.width} height={img.height} alt={img.caption} loading="lazy" />
              )}
              <div className="row__body">
                <p className="row__title">
                  <StatusBadge status={img.status} />
                  {img.status === "published" ? <Link href={`/p/${img.id}`}>{img.caption}</Link> : <span>{img.caption}</span>}
                </p>
                <p className="row__meta">
                  {jstDate(img.createdAt)} 投稿
                  {img.status === "published" && ` · ${img.copyCount}回コピー`}
                </p>
                {img.status === "pending" && <p className="row__note">確認が済むとギャラリーに公開されます。</p>}
                {img.status === "rejected" && <p className="row__note">規約に合わないため、公開を見送りました。</p>}
                {img.status === "hidden" && <p className="row__note">報告が重なったため、確認のあいだ非公開にしています。</p>}
              </div>
              <div className="row__actions">
                {img.status === "published" && (
                  <button type="button" className="btn btn--small" onClick={() => copyMarkdown(img)}>
                    コピー
                  </button>
                )}
                {img.status !== "rejected" && (
                  <button type="button" className="linkish" onClick={() => remove(img.id)}>
                    消す
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
