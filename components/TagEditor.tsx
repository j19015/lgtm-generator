import { useRouter } from "@void/react";
import { useEffect, useRef, useState } from "react";
import { TAGS, type Tag } from "../src/tags";
import { toast } from "./clipboard";

// 管理者だけに出す、タグを直す欄（詳細ページ）。自動で付けたタグの間違いを直し、投稿の画像にタグを付ける。
// 押した語を切り替えて「保存」で送る（POST /api/admin/images/:id の action: "tags"）
export function TagEditor({ imageId, initial, onSaved }: { imageId: string; initial: Tag[]; onSaved: (tags: Tag[]) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Set<Tag>>(() => new Set(initial));
  const [busy, setBusy] = useState(false);
  // 開いたら最初の語へ、閉じたら「タグを直す」へフォーカスを移す（ボタンが消えて body に落ちないように）
  const boxRef = useRef<HTMLFieldSetElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    if (open) boxRef.current?.querySelector("button")?.focus();
    else openRef.current?.focus();
  }, [open]);
  function setOpenAndFocus(next: boolean) {
    moved.current = true;
    setOpen(next);
  }
  const changed = picked.size !== initial.length || initial.some((t) => !picked.has(t));

  function toggle(tag: Tag) {
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }

  async function save() {
    setBusy(true);
    const tags = TAGS.map((t) => t.key).filter((k) => picked.has(k));
    try {
      const res = await fetch(`/api/admin/images/${imageId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "tags", tags }),
      });
      if (!res.ok) throw new Error();
      onSaved(tags);
      // 先読みしておいた一覧（タグの絞り込み）を捨てる
      router.flushAll();
      toast("タグを保存しました");
      setOpenAndFocus(false);
    } catch {
      toast("保存できませんでした", "error");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" ref={openRef} className="linkish tag-editor__open" onClick={() => setOpenAndFocus(true)}>
        タグを直す（管理者）
      </button>
    );
  }
  return (
    <fieldset className="tag-editor" ref={boxRef}>
      <legend className="tag-editor__legend">タグ（管理者）</legend>
      <div className="tag-editor__list">
        {TAGS.map((t) => (
          <button key={t.key} type="button" className="tag-chip" aria-pressed={picked.has(t.key)} onClick={() => toggle(t.key)}>
            {t.ja}
          </button>
        ))}
      </div>
      <div className="tag-editor__actions">
        <button type="button" className="btn btn--ink btn--small" onClick={save} disabled={busy || !changed}>
          保存
        </button>
        <button
          type="button"
          className="linkish"
          onClick={() => {
            setPicked(new Set(initial));
            setOpenAndFocus(false);
          }}
        >
          やめる
        </button>
      </div>
    </fieldset>
  );
}
