// GitHub の画面で、コメント欄にカーソルがあるときだけ右下に小さなボタンを出す。
//   左の「LGTM」: おまかせの画像をその場に貼る
//   右の ▾      : 画像を選ぶ画面（picker.html?embed=1）を開き、選んだものを貼る
// GitHub の画面の作りは頻繁に変わるので、特定の要素に差し込まず、入力欄の位置に重ねて浮かべる。
(() => {
  // 文言（_locales）。ボタンの HTML の属性に入れるので、記号を逃がしておく
  // 文言は _locales から。str() は要素に直接入れる用、attr() は下の HTML の中に埋める用（エスケープする）
  const str = (key) => chrome.i18n.getMessage(key) || key;
  const attr = (key) => str(key).replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`);
  if (window.top !== window) return;

  const PICKER_W = 380;
  const PICKER_H = 470;
  let enabled = true;
  let themeSetting = "system"; // 設定の「画面の色」。system なら GitHub の画面に合わせる
  let target = null; // いま対象にしているコメント欄
  let saved = null; // ピッカーを開いたときのカーソル位置
  let pickerOpen = false;
  let rafId = 0;

  // div にすると GitHub の CSS（「textarea + div」など）が当たることがあるので、独自のタグ名にする
  const host = document.createElement("lgtmkit-button");
  host.setAttribute("data-lgtm-extension", "");
  host.style.cssText = "position:fixed;top:0;left:0;z-index:2147483646;display:none";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .btn {
        display: inline-flex; align-items: stretch; height: 26px;
        border: 1px solid var(--line); border-radius: 6px; overflow: hidden;
        background: var(--bg); color: var(--fg);
        font: 600 12px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans JP", sans-serif;
        letter-spacing: .02em;
      }
      button { all: unset; display: inline-flex; align-items: center; gap: 5px; padding: 0 8px; cursor: pointer; }
      button:hover { background: var(--hover); }
      button:focus-visible { outline: 2px solid #17794a; outline-offset: -2px; }
      .more { padding: 0 6px; border-left: 1px solid var(--line); }
      .check { color: var(--accent); }
      .panel {
        position: fixed; width: ${PICKER_W}px; height: ${PICKER_H}px; display: none;
        border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: var(--bg);
        box-shadow: 0 8px 24px rgba(20, 20, 19, .14);
      }
      .panel.is-open { display: block; }
      iframe { width: 100%; height: 100%; border: 0; display: block; }
      .wrap {
        --bg: #faf9f5; --fg: #141413; --line: #d0d7de; --hover: #f0eee6; --accent: #17794a;
      }
      .wrap[data-theme="dark"] { --bg: #191917; --fg: #edebe4; --line: #3d444d; --hover: #26261f; --accent: #4cc38a; }
    </style>
    <div class="wrap">
      <div class="btn" part="button">
        <button type="button" class="main" title="${attr("pasteRandomTitle")}">
          <svg class="check" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.4l3.2 3.1L13 4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          LGTM
        </button>
        <button type="button" class="more" title="${attr("pickImage")}" aria-label="${attr("pickImage")}" aria-haspopup="dialog" aria-expanded="false">
          <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
      <div class="panel" role="dialog" aria-label="${attr("pickerTitle")}"></div>
    </div>`;

  const btn = root.querySelector(".btn");
  const mainBtn = root.querySelector(".main");
  const moreBtn = root.querySelector(".more");
  const panel = root.querySelector(".panel");
  const wrap = root.querySelector(".wrap");
  let iframe = null;
  let iframeScheme = null;

  // ボタンを押しても、コメント欄からカーソルが外れず、GitHub のダイアログも閉じないように。
  // GitHub（Primer）のダイアログは document の capture で mousedown を受け、外側なら閉じる。
  // それより先に動く window の capture で既定動作を止めると、Primer は「処理済み」として閉じない
  window.addEventListener(
    "mousedown",
    (e) => {
      if (e.composedPath().includes(host)) e.preventDefault();
    },
    true,
  );
  mainBtn.addEventListener("click", insertRandom);
  moreBtn.addEventListener("click", () => (pickerOpen ? closePicker(true) : openPicker()));

  chrome.storage.sync.get("settings").then(({ settings }) => {
    enabled = settings?.githubButton !== false;
    themeSetting = settings?.theme ?? "system";
  });
  chrome.storage.onChanged.addListener((changes) => {
    if (!changes.settings) return;
    enabled = changes.settings.newValue?.githubButton !== false;
    themeSetting = changes.settings.newValue?.theme ?? "system";
    if (!enabled) hide();
    else wrap.dataset.theme = scheme();
  });
  // GitHub の Appearance を切り替えたときも、出ているボタンの色を合わせる
  new MutationObserver(() => {
    wrap.dataset.theme = scheme();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-color-mode"] });

  // 明るい・暗いのどちらで描くか。設定が「自動」なら、OS ではなく GitHub の画面の色（Appearance）に合わせる
  function scheme() {
    if (themeSetting === "light" || themeSetting === "dark") return themeSetting;
    const mode = document.documentElement.dataset.colorMode;
    if (mode === "light" || mode === "dark") return mode;
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  document.addEventListener("focusin", (e) => {
    const el = e.composedPath()[0];
    if (!enabled || !(el instanceof HTMLTextAreaElement)) return;
    if (isCommentField(el)) return show(el);
    // 1 行の入力欄が、フォーカスを受けてから広がることがある（返信欄など）。少し待ってもう一度見る
    setTimeout(() => recheck(el), 250);
  });
  // 打っているうちに広がる欄もあるので、入力のたびにも見る
  document.addEventListener("input", (e) => recheck(e.composedPath()[0]));
  function recheck(el) {
    if (!enabled || el === target || !(el instanceof HTMLTextAreaElement)) return;
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    if (active === el && isCommentField(el)) show(el);
  }
  document.addEventListener("focusout", () => {
    // ボタンやピッカーに移ったときは消さない
    setTimeout(() => {
      if (pickerOpen) return;
      if (target && document.activeElement !== target) hide();
    }, 120);
  });
  document.addEventListener("mousedown", (e) => {
    if (pickerOpen && !e.composedPath().includes(host)) closePicker(false);
  });
  window.addEventListener("message", onPickerMessage);

  function isCommentField(el) {
    if (!(el instanceof HTMLTextAreaElement) || el.readOnly || el.disabled) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 200 && r.height >= 36;
  }

  // コメント欄がダイアログやポップアップの中にあるときは、ボタンをコメント欄のすぐ隣に置く。
  // 外に置くと、<dialog>（showModal）や popover の下に隠れて押せず、
  // 「外側を押したら閉じる」ダイアログが閉じ、フォーカスを閉じ込めるダイアログではピッカーにフォーカスを移せない。
  // Primer の Overlay は role を持たないことがあるので、ポータルの中や position: fixed の祖先でも見分ける
  const FLOATING = 'dialog, [popover], [role="dialog"], [aria-modal="true"], [id^="__primerPortalRoot__"]';
  function isFloating(el) {
    if (el.closest(FLOATING)) return true;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).position === "fixed") return true;
    }
    return false;
  }
  function mount() {
    const parent = isFloating(target) ? target.parentElement : document.documentElement;
    if (host.parentNode !== parent) parent.appendChild(host);
  }

  function show(el) {
    target = el;
    wrap.dataset.theme = scheme();
    mount();
    host.style.display = "block";
    cancelAnimationFrame(rafId);
    const follow = () => {
      if (!target?.isConnected) return hide();
      if (!host.isConnected) mount(); // GitHub の画面が描き直して外したとき
      place();
      rafId = requestAnimationFrame(follow);
    };
    follow();
  }

  function hide() {
    cancelAnimationFrame(rafId);
    closePicker(false);
    host.style.display = "none";
    target = null;
    // ダイアログの中に置いたままにすると、GitHub の CSS（:last-child など）に影響しうるので外に戻す
    if (host.parentNode !== document.documentElement) document.documentElement.appendChild(host);
  }

  // コメント欄の右下の内側に置く。ピッカーはボタンの上（入らなければ下）に開く
  function place() {
    const r = target.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    // ダイアログに transform などがあると position: fixed の基準が画面の左上からずれるので、その分を引く
    const o = host.getBoundingClientRect();
    const visible = r.bottom > 0 && r.top < innerHeight;
    btn.style.visibility = visible ? "visible" : "hidden";
    const x = Math.min(r.right, innerWidth) - b.width - 8;
    const y = Math.min(r.bottom, innerHeight) - b.height - 8;
    btn.style.transform = `translate(${Math.round(x - o.left)}px, ${Math.round(Math.max(y, r.top + 6) - o.top)}px)`;
    btn.style.position = "fixed";
    btn.style.top = "0";
    btn.style.left = "0";
    if (pickerOpen) {
      const px = Math.max(8, Math.min(x + b.width - PICKER_W, innerWidth - PICKER_W - 8));
      const above = y - PICKER_H - 6;
      const py = above >= 8 ? above : Math.min(y + b.height + 6, innerHeight - PICKER_H - 8);
      panel.style.left = `${Math.round(px - o.left)}px`;
      panel.style.top = `${Math.round(Math.max(8, py) - o.top)}px`;
    }
  }

  function openPicker() {
    if (!target) return;
    saved = { start: target.selectionStart, end: target.selectionEnd };
    const s = scheme();
    wrap.dataset.theme = s;
    // 前に開いたときから色が変わっていたら、ピッカーを作り直す
    if (iframe && iframeScheme !== s) {
      iframe.remove();
      iframe = null;
    }
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframeScheme = s;
      iframe.src = chrome.runtime.getURL(`picker/picker.html?embed=1&scheme=${s}`);
      iframe.title = str("pickerTitle");
      iframe.allow = "clipboard-write";
      panel.append(iframe);
    }
    pickerOpen = true;
    panel.classList.add("is-open");
    moreBtn.setAttribute("aria-expanded", "true");
    place();
    iframe.focus();
  }

  function closePicker(refocus) {
    if (!pickerOpen) return;
    pickerOpen = false;
    panel.classList.remove("is-open");
    moreBtn.setAttribute("aria-expanded", "false");
    if (refocus) restoreCaret();
  }

  function onPickerMessage(e) {
    if (!iframe || e.source !== iframe.contentWindow || e.data?.source !== "lgtm-picker") return;
    if (e.data.type === "close") closePicker(true);
    if (e.data.type === "pick" && typeof e.data.markdown === "string") {
      closePicker(true);
      insert(e.data.markdown);
    }
  }

  function restoreCaret() {
    if (!target) return;
    target.focus();
    if (saved) target.setSelectionRange(saved.start, saved.end);
  }

  async function insertRandom() {
    if (!target) return;
    mainBtn.disabled = true;
    try {
      const res = await chrome.runtime.sendMessage({ type: "random" });
      if (!res?.ok) return flash(str("loadImageFailed"));
      insert(res.markdown);
      chrome.runtime.sendMessage({ type: "used", item: res.item });
    } finally {
      mainBtn.disabled = false;
    }
  }

  function insert(markdown) {
    const el = target;
    if (!el) return;
    el.focus();
    const before = el.value.slice(0, el.selectionStart ?? 0);
    const text = before && !before.endsWith("\n") ? `\n\n${markdown}` : markdown;
    // execCommand なら GitHub（React）にも入力が伝わり、Ctrl+Z で戻せる
    if (!document.execCommand("insertText", false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
    }
  }

  function flash(text) {
    mainBtn.title = text;
    mainBtn.style.color = "#b3261e";
    setTimeout(() => {
      mainBtn.title = str("pasteRandomTitle");
      mainBtn.style.color = "";
    }, 2000);
  }
})();
