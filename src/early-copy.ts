// JS（React）が動く前に押されたカードでも、コピーできるようにする小さなスクリプト（第2期 S1）。
// 遅い回線では、カードが見えてから押せるようになるまで数秒かかり、その間に押しても何も起きなかった。
// ページの頭に直に書き、カードの data-md をコピーして、画面の下に知らせを出す。
// トップでコピーしたら、説明を畳む印（lgtm_seen、src/recent.ts）も付ける。
// React が動いたら（window.__lgtmReady）何もしない。知らせは body の末尾に足す（React 19 は body に足された要素を水和で無視する）
export const EARLY_COPY_SCRIPT = `(function(){
document.addEventListener("click",function(e){
if(window.__lgtmReady)return;
var b=e.target&&e.target.closest&&e.target.closest("[data-md]");
if(!b||!navigator.clipboard)return;
e.preventDefault();
navigator.clipboard.writeText(b.getAttribute("data-md")).then(function(){
if(location.pathname==="/"||location.pathname==="/en")document.cookie="lgtm_seen=1; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");
var r=document.createElement("div");r.className="toast-region";r.setAttribute("data-early","");
var t=document.createElement("div");t.className="toast toast--ok";t.setAttribute("role","status");
r.appendChild(t);document.body.appendChild(r);
setTimeout(function(){t.textContent=document.documentElement.lang==="en"?"Copied the Markdown":"Markdown をコピーしました"},50);setTimeout(function(){r.remove()},2600);
},function(){});
},true);
})();`;
