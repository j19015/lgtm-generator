import { Link, useRouter, useShared } from "@void/react";
import { type ChangeEvent, type DragEvent, type FormEvent, useEffect, useRef, useState } from "react";
import { SignInButton } from "../components/SignInButton";
import { copyMarkdown, toast } from "../components/clipboard";
import { CreateSwitch } from "../components/CreateSwitch";
import { errorText, responseError } from "../components/errors";
import { langHeaders, localePath, useLang, useT } from "../components/i18n";
import { revealPanel } from "../components/reveal-panel";
import { CAPTIONS, type Caption, subline } from "../src/captions";
import { TERMS_VERSION } from "../src/terms";

const MAX_BYTES = 8 * 1024 * 1024;
// 小さすぎる画像は断る。src/lgtm.ts の UPLOAD_MIN_W・UPLOAD_MIN_H と同じ値（あちらは cloudflare:workers を読むので画面から import できない）
const MIN_WIDTH = 400;
const MIN_HEIGHT = 250;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function Upload() {
  const { viewer } = useShared();
  return (
    <>
      <CreateSwitch current="upload" />
      {viewer ? <UploadForm /> : <SignInFirst />}
    </>
  );
}

function SignInFirst() {
  const lang = useLang();
  const t = useT();
  return (
    <div className="gate">
      <h1 className="page-title">{t("手元の写真を投稿する", "Upload your own photo")}</h1>
      <p className="lede">
        {t(
          "自分で撮った写真や描いた絵から LGTM 画像を作り、ギャラリーに投稿できます。投稿には GitHub のログインが必要です。",
          "Turn a photo you took or a picture you drew into an LGTM image and share it in the gallery. You need to sign in with GitHub to upload.",
        )}
      </p>
      <ol className="steps">
        <li>{t("GitHub でログイン", "Sign in with GitHub")}</li>
        <li>{t("画像を選んで文字を決める", "Choose an image and a caption")}</li>
        <li>{t("多くの画像はすぐ PR に貼れます（ギャラリーへの公開は確認のあと）", "Most images can go into a PR right away (they appear in the gallery after review)")}</li>
      </ol>
      <SignInButton className="btn btn--ink" next="/upload">
        {t("GitHub でログイン", "Sign in with GitHub")}
      </SignInButton>
      <p className="panel__note">
        {t("名前とアイコンは投稿者として表示されます。", "Your name and avatar are shown as the uploader.")}
        <br />
        <Link href={localePath(lang, "/terms")}>{t("利用規約を読む", "Read the terms of use")}</Link>
      </p>
    </div>
  );
}

function UploadForm() {
  const router = useRouter();
  const lang = useLang();
  const t = useT();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState<Caption>("LGTM");
  const [agree, setAgree] = useState(false);
  const [sending, setSending] = useState(false);
  // shareable: 自動チェックで気になる点が無く、確認前でも PR に貼れる（src/present.ts の linkShareable）
  type Done = { id: string; caption: string; imageUrl: string; markdown: string; shareable: boolean };
  const [done, setDone] = useState<Done | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  // 選んだ画像を縮めているあいだ（大きな写真ではスマホで数秒かかる）。続けて選んだときは、最後に選んだものだけを使う
  const [preparing, setPreparing] = useState(false);
  const pickToken = useRef(0);

  async function pick(f: File | undefined) {
    if (!f || sending) return;
    const token = ++pickToken.current;
    if (!TYPES.includes(f.type)) return toast(t("JPEG・PNG・WebP の画像を選んでください", "Choose a JPEG, PNG, or WebP image"), "error");
    // 小さすぎる画像は、送る前にここで断る（サーバーでも確かめるが、送ってから断られるのを避ける）
    const original = URL.createObjectURL(f);
    const size = await imageSize(original);
    URL.revokeObjectURL(original);
    if (size && (size.width < MIN_WIDTH || size.height < MIN_HEIGHT)) {
      return toast(t(`${MIN_WIDTH}×${MIN_HEIGHT} 以上の画像を選んでください`, `Choose an image at least ${MIN_WIDTH}×${MIN_HEIGHT}`), "error");
    }
    // 仕上がりと同じ 8:5 に中央で切り、長辺 1600px までに縮めてから送る（第2期 U2・U3）。
    // スマホの 48MP の写真でも 8MB に収まり、見本と仕上がりの切り方がそろう（サーバーは同じ形なので切らない）。
    // 写真の位置情報（EXIF）も送らずに済む。縮められないブラウザでは元のまま送る
    setPreparing(true);
    const ready = (await fitForUpload(f)) ?? f;
    if (token !== pickToken.current) return;
    setPreparing(false);
    if (ready.size > MAX_BYTES) return toast(t("画像は 8MB までです", "Images must be 8 MB or smaller"), "error");
    const url = URL.createObjectURL(ready);
    setFile(ready);
    setPreview(url);
    setDone(null);
    // 選ぶと投稿欄が縮んで描き直される。描き終わってから動かさないと、見本の上が画面の外に出る（第2期 U22）
    requestAnimationFrame(() => requestAnimationFrame(() => revealPanel(panelRef.current)));
  }

  // スクリーンショットなどを、そのまま貼り付けても選べるように（送っている途中は受け付けない）
  const pickRef = useRef(pick);
  pickRef.current = pick;
  const sendingRef = useRef(sending);
  sendingRef.current = sending;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
      if (!f || sendingRef.current) return;
      e.preventDefault();
      pickRef.current(f);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files[0]);
  }

  // 受け付けたら見出しへフォーカスを移し、画面の頭を見せる（スマホでは送信ボタンの位置のままだと何も見えない）
  const doneRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!done) return;
    doneRef.current?.focus({ preventScroll: true });
    doneRef.current?.scrollIntoView({ block: "start" });
  }, [done]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file || !agree || sending || preparing) return;
    setSending(true);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("caption", caption);
      body.set("agree", TERMS_VERSION);
      const res = await fetch("/api/uploads", { method: "POST", body, headers: langHeaders() });
      const data = (await res.json().catch(() => ({}))) as { image?: Done; error?: string };
      if (!res.ok || !data.image) throw responseError(res, data);
      setDone(data.image);
      // 先読みしておいたページ（一覧・自分の投稿など）を捨てる。古い一覧を見せないため
      router.flushAll();
      setFile(null);
      setPreview(null);
    } catch (err) {
      toast(errorText(err, t("投稿できませんでした", "Couldn’t upload")), "error");
    } finally {
      setSending(false);
    }
  }

  const sub = subline(caption);

  if (done) {
    return (
      <div className="gate">
        {/* 表示したらここへフォーカスを移す（フォームが入れ替わって、読み上げでは何が起きたか分からないため） */}
        <h1 className="page-title" tabIndex={-1} ref={doneRef}>
          {t("受け付けました", "Received")}
        </h1>
        <img className="panel__result" src={done.imageUrl} alt={caption} width={800} height={500} />
        {done.shareable ? (
          <p className="lede">
            {t(
              "確認前でも、コピーして PR に貼れます。ギャラリーに出るのは確認が済んでからです。状況は「自分の投稿」で見られます。",
              "You can copy it into a PR now, before review. It appears in the gallery after review. Check its status in My uploads.",
            )}
          </p>
        ) : (
          <p className="lede">
            {t(
              "確認が済むと、PR に貼れるようになり、ギャラリーにも公開されます。状況は「自分の投稿」で見られます。",
              "After review, you can paste it into PRs and it appears in the gallery. Check its status in My uploads.",
            )}
          </p>
        )}
        <div className="gate__actions">
          {done.shareable && (
            <button type="button" className="btn btn--ink" onClick={() => copyMarkdown(done, { remember: false })}>
              {t("Markdown をコピー", "Copy Markdown")}
            </button>
          )}
          <Link href={localePath(lang, "/me")} className={done.shareable ? "btn btn--line" : "btn btn--ink"}>
            {t("自分の投稿", "My uploads")}
          </Link>
          <button type="button" className="btn btn--line" onClick={() => setDone(null)}>
            {t("続けて投稿する", "Upload another")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="studio" onSubmit={onSubmit}>
      <section className="studio__browse" aria-labelledby="upload-title">
        <h1 id="upload-title" className="page-title">
          {t("手元の写真を投稿する", "Upload your own photo")}
        </h1>
        <p className="lede">
          {t(
            "自分で撮った写真や、自分に権利のある画像だけを投稿できます。800×500 に切り抜いて文字を載せ、確認のあとで公開します。",
            "Only upload photos you took or images you hold the rights to. We crop them to 800×500, add the caption, and publish them after review.",
          )}
        </p>

        <label
          className={`drop ${dragging ? "drop--over" : ""} ${preview ? "drop--filled" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={inputRef}
            type="file"
            accept={TYPES.join(",")}
            className="drop__input"
            onChange={(e: ChangeEvent<HTMLInputElement>) => pick(e.target.files?.[0])}
          />
          {preview ? (
            <span className="drop__name">{preparing ? t("画像を整えています…", "Preparing the image…") : t(`${file?.name} — 別の画像にするには、ここを押す`, `${file?.name} — click here to choose another`)}</span>
          ) : (
            <>
              {/* スマホではドロップできないので、「選ぶ」を先に書く（第2期 S） */}
              <span className="drop__title">{preparing ? t("画像を整えています…", "Preparing the image…") : t("押して画像を選ぶ", "Click to choose an image")}</span>
              <span className="drop__hint">
                {t(
                  "ここへのドロップや貼り付けもできます。JPEG・PNG・WebP、400×250 以上。8:5 に切って、大きな写真は縮めてから送ります",
                  "You can also drop or paste it here. JPEG, PNG, or WebP, at least 400×250. We crop it to 8:5 and shrink large photos before sending",
                )}
              </span>
            </>
          )}
        </label>

        <section className="rules" aria-labelledby="rules-title">
          <h2 id="rules-title" className="section-title">
            {t("投稿できないもの", "Not allowed")}
          </h2>
          <ul>
            <li>{t("他の人が撮った写真や、ネットで拾った画像", "Photos taken by others, or images found online")}</li>
            <li>{t("人の顔がはっきり写った写真（本人の同意があっても控えてください）", "Photos where people’s faces are clearly visible (even with their consent)")}</li>
            <li>{t("アニメ・ゲームのキャラクター、ロゴ、商品の画像", "Anime or game characters, logos, or product images")}</li>
            <li>{t("暴力・性的な表現、差別、誰かを傷つける内容", "Violent or sexual content, discrimination, or anything hurtful")}</li>
            <li>{t("住所や車のナンバーなど、場所や人が分かる情報", "Information that identifies a place or person, such as addresses or license plates")}</li>
          </ul>
        </section>
      </section>

      <aside ref={panelRef} className="studio__panel" aria-label={t("仕上がり", "Result")} tabIndex={-1}>
        <div className="panel">
          <div className={`preview ${preview ? "" : "preview--empty"}`}>
            {preview ? (
              <>
                <img src={preview} alt="" />
                <div className="preview__text" aria-hidden="true">
                  <span className={`preview__caption preview__caption--${caption.length <= 4 ? "l" : caption.length <= 6 ? "m" : "s"}`}>
                    {caption}
                  </span>
                  {sub && <span className="preview__sub">{sub}</span>}
                </div>
              </>
            ) : (
              <span>{t("画像を選んでください", "Choose an image")}</span>
            )}
          </div>

          <fieldset className="captions">
            <legend>{t("文字", "Caption")}</legend>
            <div className="segmented">
              {CAPTIONS.map((c) => (
                <label key={c} className="segmented__item">
                  <input type="radio" name="caption" value={c} checked={caption === c} onChange={() => setCaption(c)} />
                  <span>{c}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="consent">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>
              {lang === "en" ? (
                <>
                  I’ve read the <Link href="/en/terms">terms of use</Link> and confirm I hold the rights to this image
                </>
              ) : (
                <>
                  <Link href="/terms">利用規約</Link>を読み、自分に権利のある画像であることを確かめました
                </>
              )}
            </span>
          </label>

          {/* 送っているあいだも disabled にしない（フォーカスが body に落ちるため）。二度押しは onSubmit が止める */}
          <button
            type="submit"
            className="btn btn--ink btn--block"
            disabled={!file || !agree}
            aria-disabled={sending || undefined}
            aria-describedby="send-hint"
          >
            {sending ? t("送っています…", "Sending…") : t("確認に送る", "Send for review")}
          </button>
          {/* 押せない理由を、押せないあいだだけ出す */}
          {(!file || !agree) && !sending && (
            <p id="send-hint" className="send-hint">
              {!file ? t("画像を選ぶと送れます。", "Choose an image to send.") : t("利用規約への同意にチェックすると送れます。", "Check the box to agree to the terms to send.")}
            </p>
          )}
          <p className="panel__note">{t("公開までに少し時間がかかります。投稿は1日10枚までです。", "Publishing takes a little while. You can upload up to 10 images a day.")}</p>
        </div>
      </aside>
    </form>
  );
}

// 画像の縦横の大きさ。読めない形式なら null（そのときはサーバーの確認に任せる）
function imageSize(url: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// 仕上がり（800×500）と同じ 8:5 に中央で切り、幅 1600px までの JPEG にする。できなければ null
async function fitForUpload(f: File): Promise<File | null> {
  try {
    // imageOrientation の "from-image" を知らない古いブラウザでは例外になるので、指定なしで読み直す（いまのブラウザは既定で向きを直す）
    const bitmap = await createImageBitmap(f, { imageOrientation: "from-image" }).catch(() => createImageBitmap(f));
    try {
    const ratio = 8 / 5;
    let sw = bitmap.width;
    let sh = Math.round(sw / ratio);
    if (sh > bitmap.height) {
      sh = bitmap.height;
      sw = Math.round(sh * ratio);
    }
    const sx = Math.round((bitmap.width - sw) / 2);
    const sy = Math.round((bitmap.height - sh) / 2);
    const w = Math.min(1600, sw);
    const h = Math.round(w / ratio);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    // 透明な所は白にする（JPEG は透明を持てず、黒くなるため）
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) return null;
    return new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}
