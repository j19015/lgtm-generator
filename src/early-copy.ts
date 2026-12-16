// JS（React）が動く前に押されたカードでも、コピーできるようにする小さなスクリプト（第2期 S1）。
// 遅い回線では、カードが見えてから押せるようになるまで数秒かかり、その間に押しても何も起きなかった。
// ページの頭に直に書き、カードの data-md をコピーして、画面の下に知らせを出す。
// トップでコピーしたら、説明を畳む印（lgtm_seen、src/recent.ts）も付ける。
// 初めてのコピー（lgtm_seen が無く、最近の履歴も空）なら、components/clipboard.ts と同じく貼る場所を 2 行目に添える。
// React が動いたら（window.__lgtmReady）何もしない。知らせは body の末尾に足す（React 19 は body に足された要素を水和で無視する）
export const EARLY_COPY_SCRIPT = `(function(){
document.addEventListener("click",function(e){
if(window.__lgtmReady)return;
var b=e.target&&e.target.closest&&e.target.closest("[data-md]");
if(!b||!navigator.clipboard)return;
e.preventDefault();
navigator.clipboard.writeText(b.getAttribute("data-md")).then(function(){
var en=document.documentElement.lang==="en",first=document.cookie.split(/;\\s*/).indexOf("lgtm_seen=1")<0;
try{var h=JSON.parse(localStorage.getItem("lgtm:recent")||"[]");if(Array.isArray(h)&&h.length)first=false}catch(x){}
var gp=location.pathname;if(gp==="/"||/^(\\/en)?(\\/tags\\/[a-z-]+)?$/.test(gp))document.cookie="lgtm_seen=1; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");
var r=document.createElement("div");r.className="toast-region";r.setAttribute("data-early","");
var t=document.createElement("div");t.className="toast toast--ok";t.setAttribute("role","status");if(first)t.setAttribute("data-note","");
r.appendChild(t);document.body.appendChild(r);
var m=en?"Copied the Markdown":"Markdown をコピーしました",n=en?"Paste it into a GitHub PR comment to show the image":"GitHub の PR のコメント欄に貼ると、画像で表示されます";
setTimeout(function(){if(!first){t.textContent=m;return}var s=document.createElement("span");s.className="toast__text";s.textContent=m;var k=document.createElement("span");k.className="toast__note";k.textContent=n;s.appendChild(k);t.appendChild(s)},50);setTimeout(function(){r.remove()},first?6000:2600);
},function(){});
},true);
})();`;
