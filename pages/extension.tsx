import { useEffect, useState, type ReactNode } from "react";
import { CopyButton } from "../components/CopyButton";
// いちばん新しい版。main の manifest の version を上げると Releases に同じ版が出るので、ここを正とする
import { version as LATEST } from "../extension/manifest.json";

// ストアに出るまでは、GitHub Releases の ZIP を「パッケージ化されていない拡張機能」として読み込んでもらう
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

export default function Extension() {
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
          // 誰の何に入っているかを主語で言う。古い版のままなら、更新の手順へ案内する
          <div className="ext__status ext__status--old" role="status">
            <span>
              このブラウザの拡張はバージョン {version} です。新しいバージョン {LATEST} があります。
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
            <a className="btn btn--ink" href={ZIP_URL}>
              ZIP をダウンロード（{LATEST}）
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
        ツールバーのアイコンからも画像を選べます。☆ を押した画像はお気に入りになり、右クリックのメニューにも並びます。サイトのお気に入りとは別々に保存されます。
      </p>

      <section className="prose ext__section" id="install">
        <h2>入れ方</h2>
        <p>Chrome ウェブストアへの公開を準備しています。それまでは ZIP から入れてください（1分ほどです）。</p>
        <ol className="ext__steps">
          <li>
            <a href={ZIP_URL}>lgtm-extension.zip</a> をダウンロードして展開します。
          </li>
          <li>
            アドレスバーに <code>chrome://extensions</code> を入れて開きます。
            <CopyButton text="chrome://extensions" label="chrome://extensions をコピー" className="ext__copy" done="コピーしました。アドレスバーに貼ってください" />
          </li>
          <li>右上の「デベロッパー モード」をオンにします。</li>
          <li>「パッケージ化されていない拡張機能を読み込む」を押し、展開したフォルダを選びます。</li>
        </ol>
        <p>
          入れるとこのページが開き、「このブラウザに入りました」と表示されます。Edge・Arc・Brave など Chromium 系のブラウザでも同じ手順で使えます。
        </p>

        <h2 id="update">更新のしかた</h2>
        <p>ZIP から入れた拡張は、自動では新しくなりません。新しいバージョンが出たら、次の手順で入れ替えてください。前と同じフォルダの中身を入れ替えれば、お気に入りや設定はそのまま残ります。</p>
        <ol className="ext__steps">
          <li>
            新しい <a href={ZIP_URL}>lgtm-extension.zip</a> をダウンロードして展開し、前に読み込んだフォルダの中身と入れ替えます。
          </li>
          <li>
            アドレスバーに <code>chrome://extensions</code> を入れて開き、LGTM の欄の更新ボタン（丸い矢印）を押します。
            <CopyButton text="chrome://extensions" label="chrome://extensions をコピー" className="ext__copy" done="コピーしました。アドレスバーに貼ってください" />
          </li>
          <li>このページを開き直し、「最新のバージョン」と出れば完了です。</li>
        </ol>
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
