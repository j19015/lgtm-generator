import { Link } from "@void/react";
import { useState } from "react";
import { copyText, countCopy, toast } from "../../components/clipboard";
import type { Props } from "./[id].server";

export default function Detail({ image }: Props) {
  const [reported, setReported] = useState(false);
  const formats = [
    { key: "md", label: "Markdown", hint: "画像を押すとこのページへ", value: image.markdown },
    { key: "md-img", label: "Markdown（画像だけ）", hint: "", value: `![${image.caption}](${image.imageUrl})` },
    { key: "html", label: "HTML", hint: "幅を指定したいとき", value: `<img src="${image.imageUrl}" alt="${image.caption}" width="400">` },
    { key: "url", label: "画像の URL", hint: "", value: image.imageUrl },
  ];

  async function copy(value: string, label: string) {
    if (await copyText(value)) {
      countCopy(image.id);
      toast(`${label} をコピーしました`);
    } else {
      toast("コピーできませんでした", "error");
    }
  }

  async function report() {
    if (!window.confirm("この画像を問題があるとして報告しますか？")) return;
    const res = await fetch(`/api/images/${image.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setReported(true);
      toast("報告を受け付けました。ありがとうございます");
    } else {
      toast("報告できませんでした", "error");
    }
  }

  const c = image.credit;
  return (
    <article className="detail">
      <div className="detail__media">
        <img src={image.imageUrl} width={image.width} height={image.height} alt={image.caption} />
      </div>

      <div className="detail__side">
        <p className="eyebrow">
          <Link href="/">ギャラリー</Link> / {image.id}
        </p>
        <h1 className="page-title">{image.caption}</h1>

        <ul className="snippets">
          {formats.map((f) => (
            <li key={f.key} className="snippet">
              <div className="snippet__head">
                <span className="snippet__label">{f.label}</span>
                {f.hint && <span className="snippet__hint">{f.hint}</span>}
              </div>
              <div className="snippet__row">
                <code className="snippet__code">{f.value}</code>
                <button type="button" className="btn btn--small" onClick={() => copy(f.value, f.label)}>
                  コピー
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

        <p className="detail__foot">
          <span>{image.copyCount} 回コピーされました</span>
          <button type="button" className="linkish" onClick={report} disabled={reported}>
            {reported ? "報告済み" : "問題を報告"}
          </button>
        </p>
      </div>
    </article>
  );
}
