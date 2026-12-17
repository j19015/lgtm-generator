import { useEffect, useState, type ReactNode } from "react";
import { CopyButton } from "../components/CopyButton";
import { useLang } from "../components/i18n";
// いちばん新しい版。main の manifest の version を上げると Releases に同じ版が出るので、ここを正とする
import { version as LATEST } from "../extension/manifest.json";

// ふだんはストアから入れてもらう。ストアを使えない人向けに、GitHub Releases の ZIP も残す
const STORE_URL = "https://chromewebstore.google.com/detail/dpdgjmleoojebcenannplkihhcekijbc";
const ZIP_URL = "https://github.com/j19015/lgtmkit/releases/latest/download/lgtm-extension.zip";
const SOURCE_URL = "https://github.com/j19015/lgtmkit/tree/main/extension";
const ISSUES_URL = "https://github.com/j19015/lgtmkit/issues";

// 拡張の content/site.js が <html data-lgtm-extension="0.1.0"> を付ける
function useInstalledVersion() {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setVersion(document.documentElement.dataset.lgtmExtension ?? null);
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lgtm-extension"] });
    return () => mo.disconnect();
  }, []);
  return version;
}

// "0.10.0" と "0.9.1" のような版を数として比べる。a が古ければ true
function isOlder(a: string, b: string) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0;
  }
  return false;
}

function useJustInstalled() {
  const [yes, setYes] = useState(false);
  useEffect(() => setYes(new URLSearchParams(location.search).has("installed")), []);
  return yes;
}

// 英語版（/en/extension）も同じ部品。拡張そのもの（メニューやポップアップ）は 0.4.0 からブラウザの言語に合わせて日本語か英語になる
export default function Extension() {
  return useLang() === "en" ? <ExtensionEn /> : <ExtensionJa />;
}

function ExtensionEn() {
  const version = useInstalledVersion();
  const justInstalled = useJustInstalled();

  return (
    <article className="ext">
      <header className="ext__head">
        <p className="eyebrow">Chrome extension</p>
        <h1 className="page-title">Paste LGTM without leaving GitHub.</h1>
        <p className="lede">
          Use it from a button in the comment box, the right-click menu, or a keyboard shortcut. No sign-in needed. Works in Chrome, Edge, and other browsers on desktop.
        </p>
        <div className="ext__slot">
        {version && isOlder(version, LATEST) ? (
          <div className="ext__status ext__status--old" role="status">
            <span>
              The extension in this browser is version {version}. Version {LATEST} is on its way.
            </span>
            <a href="#update" className="btn btn--small">
              How to update
            </a>
          </div>
        ) : version ? (
          <p className="ext__status" role="status">
            <CheckIcon />
            {justInstalled
              ? "Installed in this browser. Try the three ways to use it below"
              : `Installed in this browser. You have the latest version, ${version}`}
          </p>
        ) : (
          <div className="ext__actions">
            <a className="btn btn--ink" href={STORE_URL}>
              Add from Chrome Web Store
            </a>
            <a className="btn btn--line" href="#install">
              How to install
            </a>
          </div>
        )}
        </div>
      </header>

      <section className="ext__uses" aria-label="Ways to use it">
        <Use title="Comment box button">
          <p>
            Put your cursor in a GitHub comment box and <span className="ext__chip">✓ LGTM ▾</span> appears at the bottom right.{" "}
            The left side pastes a random image, and ▾ lets you pick one. It’s inserted at the cursor.
          </p>
        </Use>
        <Use title="Right-click">
          <p>
            Right-click in a text box and choose “LGTM” to paste. It also works outside GitHub, in Slack, GitLab, and other text boxes.{" "}
            Outside a text box, it copies to the clipboard.
          </p>
        </Use>
        <Use title="Keyboard shortcuts">
          <p>
            <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd> pastes a random image. <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>K</kbd> opens the
            picker. On a Mac, use <kbd>⌥ Option</kbd> instead of Alt. Change the keys at <code>chrome://extensions/shortcuts</code> (paste it into the address bar).{" "}
            <CopyButton
              text="chrome://extensions/shortcuts"
              label="Copy chrome://extensions/shortcuts"
              className="ext__copy"
              done="Copied. Paste it into the address bar"
            />
          </p>
        </Use>
      </section>
      <p className="ext__note">
        You can also pick images from the toolbar icon. Images you star with ☆ become favorites and also show in the right-click menu. They’re saved separately from the site’s favorites. Random picks can be narrowed to a tag such as Cats in the extension’s settings or on the Random tab (from version 0.5.0). The extension’s menus follow your browser’s language (English or Japanese, from version 0.4.0).
      </p>

      <section className="prose ext__section" id="install">
        <h2>Install</h2>
        <ol className="ext__steps">
          <li>
            Open the <a href={STORE_URL}>Chrome Web Store page</a>.
          </li>
          <li>Click “Add to Chrome”, then “Add extension” in the dialog.</li>
        </ol>
        <p>
          After installing, this page opens and shows “Installed in this browser”. You can install it from the same store in other Chromium browsers, such as Edge, Arc, and Brave.
        </p>

        <h2 id="update">How to update</h2>
        <p>
          The browser updates extensions from the store automatically. New versions arrive after the store’s review, so it can take a few days after release. To update right away, open <code>chrome://extensions</code>, turn on “Developer mode” at the top right, and click “Update”.
        </p>
        <p>
          Extensions installed from a ZIP don’t update automatically. See <a href="#zip">If you installed from a ZIP</a>.
        </p>

        <h2 id="zip">If you installed from a ZIP</h2>
        <p>Extensions installed from a ZIP don’t update automatically. Please switch to the store version. If both are installed, you’ll see two buttons in the comment box.</p>
        <ol className="ext__steps">
          <li>
            Type <code>chrome://extensions</code> into the address bar and open it.
            <CopyButton text="chrome://extensions" label="Copy chrome://extensions" className="ext__copy" done="Copied. Paste it into the address bar" />
          </li>
          <li>Find the LGTM extension marked “Unpacked extension” and click “Remove”.</li>
          <li>
            Install it again from the <a href={STORE_URL}>Chrome Web Store</a>.
          </li>
        </ol>
        <p>Favorites and recently used images don’t carry over to the store version.</p>
        <p>
          If you can’t use the store, for example because of company settings, unzip <a href={ZIP_URL}>lgtm-extension.zip</a> ({LATEST}) and load it with “Load unpacked” in <code>chrome://extensions</code>.
        </p>
      </section>

      <section className="prose ext__section" id="privacy">
        <h2>Data it handles</h2>
        <ul>
          <li>Favorites and recently used images are stored only in your browser. Favorites sync to your other devices through Chrome sync on the same account.</li>
          <li>It only talks to this site’s images and API. It sends the ID of the image you used, which counts toward “Popular”.</li>
          <li>It doesn’t read the contents of GitHub or any other page, or send them anywhere. When pasting, it only inserts text into the text box with your cursor.</li>
          <li>There’s no analytics or advertising.</li>
        </ul>

        <h2>Permissions</h2>
        <table className="ext__perms">
          <tbody>
            <tr>
              <th scope="row">Read and change data on github.com</th>
              <td>To show the button in comment boxes and insert the Markdown of the image you choose</td>
            </tr>
            <tr>
              <th scope="row">Access to this site</th>
              <td>To read the image list and count uses</td>
            </tr>
            <tr>
              <th scope="row">Context menus</th>
              <td>To show the “LGTM” menu</td>
            </tr>
            <tr>
              <th scope="row">Active tab (activeTab, scripting)</th>
              <td>To paste into a text box in the current tab, only when you use the right-click menu or a shortcut</td>
            </tr>
            <tr>
              <th scope="row">Storage</th>
              <td>To keep favorites, recently used images, and settings</td>
            </tr>
          </tbody>
        </table>
        <p>
          The extension’s code is public on <a href={SOURCE_URL}>GitHub</a>. Let us know about any concerns in <a href={ISSUES_URL}>GitHub Issues</a>.
        </p>
      </section>
    </article>
  );
}

function ExtensionJa() {
  const version = useInstalledVersion();
  const justInstalled = useJustInstalled();

  return (
    <article className="ext">
      <header className="ext__head">
        <p className="eyebrow">Chrome 拡張</p>
        <h1 className="page-title">GitHub を離れずに、LGTM を貼る。</h1>
        <p className="lede">
          コメント欄のボタン、右クリック、ショートカットの3つから使えます。ログインはいりません。パソコンの Chrome・Edge などで使えます。
        </p>
        {/* 入っているかは表示の後に分かる。どの表示でも同じ高さの枠に入れ、切り替わっても下が動かないようにする */}
        <div className="ext__slot">
        {version && isOlder(version, LATEST) ? (
          // 誰の何に入っているかを主語で言う。ストアは審査の後に配るので、出たばかりの版はしばらく届かない
          <div className="ext__status ext__status--old" role="status">
            <span>
              このブラウザの拡張はバージョン {version} です。新しいバージョン {LATEST} を準備しています。
            </span>
            <a href="#update" className="btn btn--small">
              更新のしかた
            </a>
          </div>
        ) : version ? (
          <p className="ext__status" role="status">
            <CheckIcon />
            {justInstalled
              ? "このブラウザに入りました。下の3つの使い方を試してみてください"
              : `このブラウザに入っています。最新のバージョン ${version} です`}
          </p>
        ) : (
          <div className="ext__actions">
            <a className="btn btn--ink" href={STORE_URL}>
              Chrome ウェブストアで追加
            </a>
            <a className="btn btn--line" href="#install">
              入れ方を見る
            </a>
          </div>
        )}
        </div>
      </header>

      <section className="ext__uses" aria-label="使い方">
        <Use title="コメント欄のボタン">
          <p>
            GitHub のコメント欄にカーソルを置くと、右下に <span className="ext__chip">✓ LGTM ▾</span> が出ます。{""}
            左を押すとおまかせの1枚を、▾ から選んだ1枚をカーソルの位置に貼ります。
          </p>
        </Use>
        <Use title="右クリック">
          <p>
            入力欄で右クリックして「LGTM」から貼れます。GitHub 以外の、Slack や GitLab の入力欄でも使えます。{""}
            入力欄の外ではクリップボードにコピーします。
          </p>
        </Use>
        <Use title="ショートカット">
          <p>
            <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd> でおまかせの1枚を貼ります。<kbd>Alt</kbd> + <kbd>Shift</kbd> +{" "}
            <kbd>K</kbd> で選ぶ画面を開きます。Mac では Alt の代わりに <kbd>⌥ Option</kbd> を押します。キーは <code>chrome://extensions/shortcuts</code> で変えられます（アドレスバーに貼って開きます）。{" "}
            <CopyButton
              text="chrome://extensions/shortcuts"
              label="chrome://extensions/shortcuts をコピー"
              className="ext__copy"
              done="コピーしました。アドレスバーに貼ってください"
            />
          </p>
        </Use>
      </section>
      <p className="ext__note">
        ツールバーのアイコンからも画像を選べます。☆ を押した画像はお気に入りになり、右クリックのメニューにも並びます。サイトのお気に入りとは別々に保存されます。おまかせは、拡張の設定か「おまかせ」のタブで「猫」などのタグに絞れます（0.5.0 から）。
      </p>

      <section className="prose ext__section" id="install">
        <h2>入れ方</h2>
        <ol className="ext__steps">
          <li>
            <a href={STORE_URL}>Chrome ウェブストアのページ</a>を開きます。
          </li>
          <li>「Chrome に追加」を押し、確認の画面で「拡張機能を追加」を押します。</li>
        </ol>
        <p>
          入れるとこのページが開き、「このブラウザに入りました」と表示されます。Edge・Arc・Brave など Chromium 系のブラウザでも、同じストアから入れられます。
        </p>

        <h2 id="update">更新のしかた</h2>
        <p>
          ストアから入れた拡張は、ブラウザが自動で新しくします。新しいバージョンはストアの審査の後に届くので、公開から数日かかることがあります。すぐに新しくしたいときは、<code>chrome://extensions</code> を開き、右上の「デベロッパー モード」をオンにして「更新」を押します。
        </p>
        <p>
          ZIP から入れた拡張は自動では新しくなりません。<a href="#zip">ZIP から入れていた方へ</a>を見てください。
        </p>

        <h2 id="zip">ZIP から入れていた方へ</h2>
        <p>ZIP から入れた拡張は、自動では新しくなりません。ストア版に入れ替えてください。両方入っていると、コメント欄のボタンが2つ出ます。</p>
        <ol className="ext__steps">
          <li>
            アドレスバーに <code>chrome://extensions</code> を入れて開きます。
            <CopyButton text="chrome://extensions" label="chrome://extensions をコピー" className="ext__copy" done="コピーしました。アドレスバーに貼ってください" />
          </li>
          <li>LGTM のうち「パッケージ化されていない拡張機能」と出ている方の「削除」を押します。</li>
          <li>
            <a href={STORE_URL}>Chrome ウェブストア</a>から入れ直します。
          </li>
        </ol>
        <p>お気に入りと最近使った画像は、ストア版には引き継がれません。</p>
        <p>
          会社の設定などでストアを使えない場合は、<a href={ZIP_URL}>lgtm-extension.zip</a>（{LATEST}）を展開し、<code>chrome://extensions</code> の「パッケージ化されていない拡張機能を読み込む」から入れられます。
        </p>
      </section>

      <section className="prose ext__section" id="privacy">
        <h2>扱うデータ</h2>
        <ul>
          <li>お気に入りと最近使った画像は、ブラウザの中だけに保存します。お気に入りは Chrome の同期で、同じアカウントの別の端末にも届きます。</li>
          <li>通信するのは、このサイトの画像と API だけです。使った画像の ID を送り、「よく使われている」の並びに数えます。</li>
          <li>GitHub やほかのページの中身は読み取らず、どこにも送りません。貼るときに、カーソルのある入力欄へ文字を入れるだけです。</li>
          <li>アクセス解析や広告のための仕組みは入れていません。</li>
        </ul>

        <h2>求める権限</h2>
        <table className="ext__perms">
          <tbody>
            <tr>
              <th scope="row">github.com での読み取りと変更</th>
              <td>コメント欄にボタンを出し、選んだ画像の Markdown を入れるため</td>
            </tr>
            <tr>
              <th scope="row">このサイトとの通信</th>
              <td>画像の一覧を読み、使った回数を数えるため</td>
            </tr>
            <tr>
              <th scope="row">右クリックのメニュー</th>
              <td>「LGTM」のメニューを出すため</td>
            </tr>
            <tr>
              <th scope="row">開いているタブ（activeTab・scripting）</th>
              <td>右クリックやショートカットを押したときだけ、そのタブの入力欄に貼るため</td>
            </tr>
            <tr>
              <th scope="row">保存（storage）</th>
              <td>お気に入り・最近使ったもの・設定を残すため</td>
            </tr>
          </tbody>
        </table>
        <p>
          拡張のコードは <a href={SOURCE_URL}>GitHub</a> で公開しています。気になる点は <a href={ISSUES_URL}>GitHub の Issues</a> でお知らせください。
        </p>
      </section>
    </article>
  );
}

// 3つの使い方は順番ではないので、番号を付けない（すぐ下の「入れ方」の手順と紛らわしい）
function Use({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="ext__use">
      <h2 className="ext__use-title">{title}</h2>
      {children}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3 8.4l3.2 3.1L13 4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
