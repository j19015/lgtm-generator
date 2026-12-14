import { Link, useRouter, useShared } from "@void/react";
import { useState } from "react";
import { signOut } from "../components/auth";
import { SignInButton } from "../components/SignInButton";
import { errorText, responseError } from "../components/errors";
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
      <p className="lede">自分の投稿を見るには、GitHub でログインしてください。</p>
      <div className="gate__actions">
        <SignInButton className="btn btn--ink" next="/me">
          GitHub でログイン
        </SignInButton>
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
    // 通信が切れたときも、ログインが切れたときも、理由を出して「消す」へ戻す（第2期 U14）
    let res: Response;
    try {
      res = await fetch(`/api/uploads/${id}`, { method: "DELETE" });
    } catch (err) {
      toast(errorText(err, "消せませんでした"), "error");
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
      toast("消しました");
    } else {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      toast(responseError(res, data).message || "消せませんでした", "error");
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
            <StatusBadge status={img.status} />
            {/* 共有中（確認前でも PR に貼れる）の行も、PR を見る人が開く詳細ページへリンクする（第2期 U24） */}
            {img.status === "published" || img.shareable ? <Link href={`/p/${img.id}`}>{img.caption}</Link> : <span>{img.caption}</span>}
          </p>
          <p className="row__meta">
            {jstDate(img.createdAt)} 投稿
            {img.status === "published" && ` · ${img.copyCount}回コピー`}
          </p>
          {/* 確認前でも、自動チェックで気になる点が無かったものは本人が PR に貼れる（限定公開。src/present.ts の linkShareable） */}
          {img.status === "pending" &&
            (img.shareable ? (
              <p className="row__note">確認前でも、コピーして PR に貼れます。ギャラリーに出るのは確認が済んでからです。</p>
            ) : (
              <p className="row__note">確認が済むと、PR に貼れるようになり、ギャラリーにも公開されます。</p>
            ))}
          {img.status === "rejected" && <p className="row__note">規約に合わないため、公開を見送りました。</p>}
          {img.status === "hidden" && <p className="row__note">報告を受けたため、確認のあいだ非公開にしています。</p>}
        </div>
        <div className="row__actions">
          {img.shareable && (
            <button
              type="button"
              className="btn btn--small"
              onClick={() => copyMarkdown(img, { remember: img.status === "published" })}
              // どの行のボタンか読み上げで分かるよう、文字と投稿日を入れる（第2期 U23）
              aria-label={`${img.caption}（${jstDate(img.createdAt)}）の Markdown をコピー`}
            >
              コピー
            </button>
          )}
          {img.status !== "rejected" &&
            (confirming === img.id ? (
              <span className="row__confirm" role="group" aria-label="消すか確かめる" aria-describedby={`confirm-${img.id}`}>
                <span id={`confirm-${img.id}`} className="row__confirm-text">
                  {/* 貼られた画像は消すと PR でも表示されなくなる（第2期 U13） */}
                  {img.shareable ? "貼った PR でも表示されなくなります。元に戻せません。" : "元に戻せません。"}
                </span>
                <button type="button" className="linkish linkish--danger" onClick={() => remove(img.id)}>
                  本当に消す
                </button>
                <button type="button" className="linkish" onClick={() => cancel(img.id)} autoFocus>
                  やめる
                </button>
              </span>
            ) : (
              <button
                type="button"
                id={`del-${img.id}`}
                className="linkish"
                onClick={() => setConfirming(img.id)}
                aria-label={`${img.caption}（${jstDate(img.createdAt)}）を消す`}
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
          {active.length > 0 && <ul className="rows">{active.map(renderRow)}</ul>}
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
