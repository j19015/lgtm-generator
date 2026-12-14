import "./copy-stamp.css";

// コピーできたときに画像の上へ押す「承認スタンプ」。拡張のアイコン（肉球の承認スタンプ）と同じ考え方で、
// 指の下で「コピーできた」が分かるようにする（スマホでは画面下の通知が指から遠い）。
// 押すたびに key を変えて描き直し、アニメーションを最初から流す。読み上げは画面下の通知に任せる
export function CopyStamp({ shot }: { shot: number }) {
  if (!shot) return null;
  return (
    <span key={shot} className="stamp" aria-hidden="true">
      <span className="stamp__mark">
        <svg viewBox="0 0 16 16" width="22" height="22" fill="none">
          <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="stamp__label">COPIED</span>
      </span>
    </span>
  );
}
