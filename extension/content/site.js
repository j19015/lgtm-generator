// lgtm のサイトに「拡張が入っている」ことを知らせる（/extension のページが表示を切り替える）
document.documentElement.dataset.lgtmExtension = chrome.runtime.getManifest().version;
