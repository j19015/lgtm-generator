import { Link, useRouter, useShared } from "@void/react";
import { useState } from "react";
import { signInWithGitHub, signOut } from "../components/auth";
import { copyMarkdown, toast } from "../components/clipboard";
import { StatusBadge } from "../components/StatusBadge";
import type { Props } from "./me.server";
import { jstDate } from "../src/jst";

export default function Me(props: Props) {
  if (!props.signedIn) return <SignInFirst />;
  return <Mine images={props.images} />;
}

function SignInFirst() {
  return (
    <div className="gate">
      <h1 className="page-title">自分の投稿</h1>
      <p className="lede">
        自分の投稿を見るには、GitHub でログインしてください。
      </p>
      <div className="gate__actions">
        <button
          type="button"
          className="btn btn--ink"
          onClick={() => signInWithGitHub("/me")}
        >
          GitHub でログイン
        </button>
        <Link href="/upload" className="btn btn--line">
          投稿について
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
    const res = await fetch(`/api/uploads/${id}`, { method: "DELETE" });
    if (res.ok) {
      // 次の行の「消す」へ。最後の行なら見出しへ
      const deletable = list.filter((i) => i.status !== "rejected");
      const at = deletable.findIndex((i) => i.id === id);
      const next = deletable[at + 1] ?? deletable[at - 1];
      focusLater(next ? `del-${next.id}` : "mine-title");
      setList((l) => l.filter((i) => i.id !== id));
      // 先読みしておいたページ（一覧・自分の投稿など）を捨てる。古い一覧を見せないため
      router.flushAll();
      toast("消しました");
    } else {
      toast("消せませんでした", "error");
      focusLater(`del-${id}`);
    }
  }

  function renderRow(img: (typeof list)[number]) {
    return (
      <li key={img.id} className="row">
        {img.status === "rejected" ? (
          <div className="row__ph" aria-hidden="true" />
        ) : (
          <img
            src={img.imageUrl}
            width={img.width}
            height={img.height}
            alt={img.caption}
            loading="lazy"
          />
        )}
        <div className="row__body">
          <p className="row__title">
            <StatusBadge status={img.status} />
            {img.status === "published" ? (
              <Link href={`/p/${img.id}`}>{img.caption}</Link>
            ) : (
              <span>{img.caption}</span>
            )}
          </p>
          <p className="row__meta">
            {jstDate(img.createdAt)} 投稿
            {img.status === "published" && ` · ${img.copyCount}回コピー`}
          </p>
          {img.status === "pending" && (
            <p className="row__note">確認が済むとギャラリーに公開されます。</p>
          )}
          {img.status === "rejected" && (
            <p className="row__note">
              規約に合わないため、公開を見送りました。
            </p>
          )}
          {img.status === "hidden" && (
            <p className="row__note">
              報告が重なったため、確認のあいだ非公開にしています。
            </p>
          )}
        </div>
        <div className="row__actions">
          {img.status === "published" && (
            <button
              type="button"
              className="btn btn--small"
              onClick={() => copyMarkdown(img)}
            >
              コピー
            </button>
          )}
          {img.status !== "rejected" &&
            (confirming === img.id ? (
              <span
                className="row__confirm"
                role="group"
                aria-label="消すか確かめる"
              >
                <span className="row__confirm-text">元に戻せません。</span>
                <button
                  type="button"
                  className="linkish linkish--danger"
                  onClick={() => remove(img.id)}
                  autoFocus
                >
                  本当に消す
                </button>
                <button
                  type="button"
                  className="linkish"
                  onClick={() => cancel(img.id)}
                >
                  やめる
                </button>
              </span>
            ) : (
              <button
                type="button"
                id={`del-${img.id}`}
                className="linkish"
                onClick={() => setConfirming(img.id)}
              >
                消す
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
            自分の投稿
          </h1>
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
        <>
          {active.length > 0 && (
            <ul className="rows">{active.map(renderRow)}</ul>
          )}
          {rejected.length > 0 && (
            <details className="mine__rejected">
              <summary>公開を見送った投稿（{rejected.length}件）</summary>
              <ul className="rows">{rejected.map(renderRow)}</ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
