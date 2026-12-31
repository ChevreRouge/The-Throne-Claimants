(function () {
"use strict";
const CFG={forumId:125,forumUrl:"/f125-archives-des-rumeurs-test",profileField:"profile_field_13_24",profileUrl:"/profile?mode=editprofile&page_profil=informations"};
const state={rumours:[],cursor:0,isAdmin:false,loading:false,saving:false};
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const admin=()=>Boolean(window._userdata&&Number(window._userdata.user_level)===1);
function localUrl(v){try{const u=new URL(v,location.origin);return u.origin===location.origin?u:null;}catch(_){return null;}}
async function getDoc(url){const r=await fetch(url,{credentials:"same-origin",cache:"no-store"});if(!r.ok)throw new Error("Forumactif a répondu HTTP "+r.status);return new DOMParser().parseFromString(await r.text(),"text/html");}
function topicId(url){const m=url.match(/\/t(\d+)(?:[-/?#]|$)/);return m?Number(m[1]):0;}
async function getTopicIndex(){const queue=[CFG.forumUrl],visited=new Set(),found=new Map();while(queue.length&&visited.size<12){const u=localUrl(queue.shift());if(!u||visited.has(u.href))continue;visited.add(u.href);const doc=await getDoc(u.href);doc.querySelectorAll(".topicslist_infos a.topictitle").forEach(a=>{const link=localUrl(a.getAttribute("href")),id=link?topicId(link.pathname):0,title=a.textContent.trim();if(link&&id&&title)found.set(id,{id,title,url:link.href});});doc.querySelectorAll(".pagination a[href*='start=']").forEach(a=>{const link=localUrl(a.getAttribute("href"));if(link&&!visited.has(link.href)&&!queue.includes(link.href))queue.push(link.href);});}return [...found.values()].sort((a,b)=>b.id-a.id);}
function messageHtml(post){const source=post.querySelector(".postbody .content")||post.querySelector(".postbody")||post.querySelector(".content");if(!source)return"";const clone=source.cloneNode(true);clone.querySelectorAll(".ttc-post-actions,.profile-icons,.signature,.signature_div,.sig-content,.post_signature,script,style,iframe,object,embed,form,button,input,textarea").forEach(n=>n.remove());clone.querySelectorAll("*").forEach(n=>[...n.attributes].forEach(a=>{if(/^on/i.test(a.name)||((a.name==="href"||a.name==="src")&&/^\s*javascript:/i.test(a.value)))n.removeAttribute(a.name);}));return clone.innerHTML.trim();}
async function getRumour(topic){const doc=await getDoc(topic.url),post=[...doc.querySelectorAll(".post_row[id],.post[id]")].find(el=>/^\d+$/.test(el.id));return post?{id:topic.id,postId:Number(post.id),title:topic.title,html:messageHtml(post),url:topic.url}:null;}
async function getAllRumours(){const topics=await getTopicIndex(),all=[];for(let i=0;i<topics.length;i+=4){const batch=await Promise.all(topics.slice(i,i+4).map(async t=>{try{return await getRumour(t);}catch(e){console.warn("[TTC Rumeurs] Sujet ignoré",t.id,e);return null;}}));all.push(...batch.filter(Boolean));}return all.sort((a,b)=>b.id-a.id);}
async function profileField(){const doc=await getDoc(CFG.profileUrl+"&_ttc_rumours="+Date.now()),field=doc.getElementById(CFG.profileField);if(!field||!field.form)throw new Error("Le champ de profil « TTC - Dernière rumeur lue » est introuvable.");return{field,form:field.form};}
async function loadCursor(){const d=await profileField(),n=Number.parseInt(d.field.value,10);state.cursor=Number.isFinite(n)&&n>0?n:0;}
async function saveCursor(value){const d=await profileField();d.field.value=String(value);const body=new URLSearchParams(new FormData(d.form));body.set("submit","Enregistrer");const r=await fetch(d.form.action||"/profile",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body.toString()});if(!r.ok)throw new Error("Enregistrement de la lecture impossible (HTTP "+r.status+").");const check=await profileField(),saved=Number.parseInt(check.field.value,10)||0;if(saved!==value)throw new Error("Forumactif n'a pas confirmé l'enregistrement de la dernière rumeur lue.");state.cursor=saved;}
function unreadCount(){return state.rumours.filter(r=>r.id>state.cursor).length;}
function badge(){const el=$("#ttc-rumours-count"),button=$("#ttc-rumours-button");if(!el)return;const n=unreadCount();el.textContent=n>99?"99+":String(n);el.hidden=n===0;if(button)button.setAttribute("aria-label",n?"Rumeurs, "+n+" non lue(s)":"Rumeurs");}
function status(message,error){const el=$("#ttc-rumours-status");if(!el)return;el.textContent=message||"";el.classList.toggle("is-error",Boolean(error));el.hidden=!message;}
function editor(mode,rumour,rawMessage){
 const host=$("#ttc-rumours-editor");host.hidden=false;
 host.innerHTML='<form class="ttc-rumours-form" id="ttc-rumours-form"><label for="ttc-rumours-title">Titre de la rumeur</label><input id="ttc-rumours-title" name="title" maxlength="120" required><label for="ttc-rumours-message">Contenu</label><textarea id="ttc-rumours-message" name="message" rows="6" required></textarea><div class="ttc-rumours-form-actions"><button type="submit">'+(mode==="edit"?"Enregistrer":"Publier la rumeur")+'</button><button type="button" data-action="cancel-editor">Annuler</button></div></form>';
 $("#ttc-rumours-title",host).value=rumour?rumour.title:"";
 $("#ttc-rumours-message",host).value=rawMessage||"";
 const form=$("#ttc-rumours-form",host);form.dataset.mode=mode;if(rumour){form.dataset.topicId=String(rumour.id);form.dataset.postId=String(rumour.postId);}
 $("#ttc-rumours-title",host).focus();
}
async function openEdit(rumour){
 const doc=await getDoc("/post?p="+rumour.postId+"&mode=editpost");
 const form=[...doc.forms].find(f=>f.querySelector('input[name="mode"][value="editpost"]'));
 const field=form&&form.querySelector('textarea[name="message"]');
 if(!field)throw new Error("Le contenu original de cette rumeur est introuvable dans le formulaire Forumactif.");
 editor("edit",rumour,field.value);
}
function render(){const list=$("#ttc-rumours-list");if(!list)return;if(!state.rumours.length)list.innerHTML='<p class="ttc-rumours-empty">Aucune rumeur pour le moment.</p>';else list.innerHTML=state.rumours.map(r=>{const fresh=r.id>state.cursor;return'<article class="ttc-rumour'+(fresh?" is-new":"")+'" data-rumour-id="'+r.id+'"><header class="ttc-rumour-heading"><h3>'+esc(r.title)+'</h3>'+(fresh?'<span class="ttc-rumour-new-label">Nouvelle</span>':"")+'</header><div class="ttc-rumours-body">'+r.html+'</div>'+(state.isAdmin?'<div class="ttc-rumour-admin-actions"><button type="button" data-action="edit" data-id="'+r.id+'">Modifier</button><button type="button" data-action="delete" data-id="'+r.id+'">Supprimer</button></div>':"")+'</article>';}).join("");$("#ttc-rumours-admin-tools").hidden=!state.isAdmin;$("#ttc-rumours-mark-read").hidden=unreadCount()===0;badge();}
async function refresh(){if(state.loading)return;state.loading=true;status("Chargement des rumeurs…",false);try{const values=await Promise.all([getAllRumours(),loadCursor()]);state.rumours=values[0];render();status("",false);}catch(e){console.error("[TTC Rumeurs]",e);status("Les rumeurs n'ont pas pu être chargées. Réessaie dans un instant.",true);}finally{state.loading=false;}}
async function nativePost(url,values){const doc=await getDoc(url),form=[...doc.forms].find(f=>f.querySelector('input[name="mode"][value="'+values.mode+'"]'));if(!form)throw new Error("Formulaire natif Forumactif introuvable.");const body=new URLSearchParams(new FormData(form));Object.entries(values).forEach(([k,v])=>{if(k!=="mode")body.set(k,v);});body.set("post","Envoyer");const r=await fetch(form.action||"/post",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body.toString()});if(!r.ok)throw new Error("Publication refusée par Forumactif (HTTP "+r.status+").");}
async function createRumour(title,message){await nativePost("/post?mode=newtopic&f="+CFG.forumId,{mode:"newtopic",subject:title,message});}
async function editRumour(r,title,message){await nativePost("/post?p="+r.postId+"&mode=editpost",{mode:"editpost",p:String(r.postId),subject:title,modif_topic_title:title,message});}
async function deleteRumour(r){const doc=await getDoc(r.url),link=[...doc.querySelectorAll('a[href*="/modcp?mode=delete"]')].map(a=>localUrl(a.getAttribute("href"))).find(Boolean);if(!link)throw new Error("Lien natif de suppression du sujet introuvable.");const d=await getDoc(link.href),form=[...d.forms].find(f=>f.querySelector('input[name="mode"][value="delete"]')&&f.querySelector('input[name="t"][value="'+r.id+'"]'));if(!form)throw new Error("Formulaire de confirmation de suppression introuvable.");const body=new URLSearchParams(new FormData(form));body.set("confirm","Oui");const response=await fetch(form.action,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:body.toString()});if(!response.ok)throw new Error("Suppression refusée par Forumactif (HTTP "+response.status+").");}
let panelCloseTimer=null;function closePanel(){const p=$("#ttc-rumours-panel"),b=$("#ttc-rumours-button");if(p.hidden||p.classList.contains("is-closing"))return;p.classList.remove("is-open");p.classList.add("is-closing");b.classList.remove("is-active");b.setAttribute("aria-expanded","false");const delay=window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:300;panelCloseTimer=window.setTimeout(()=>{p.hidden=true;p.classList.remove("is-closing");panelCloseTimer=null;},delay);}
function positionBar(){
 const notif=$("#notiffi_button"),button=$("#ttc-rumours-button"),count=$("#ttc-rumours-count"),panel=$("#ttc-rumours-panel"),notifPanel=$("#notiffi_panel"),nav=$("#page-header > nav.navbar");
 if(!notif||!button||!count||!panel||!notifPanel||notif.parentElement?.classList.contains("ttc-utility-bar"))return;
 const notifCount=notif.querySelector(".unread_count"),rect=notif.getBoundingClientRect(),desktopTop=Math.max(0,rect.top)+"px",desktopRight=Math.max(0,window.innerWidth-rect.right)+"px",bar=document.createElement("div"),control=document.createElement("div"),notifControl=document.createElement("div"),parent=notif.parentNode,touchLayout=window.matchMedia("(pointer: coarse) and (hover: none)");
 bar.className="ttc-utility-bar";control.className="ttc-rumours-control";notifControl.className="ttc-notif-control";
 parent.insertBefore(bar,notif);
 /* Rumeurs dépend de la barre comme bloc de positionnement : il y reste. */
 bar.append(control,notifControl,panel);
 control.append(button,count);
 if(notifCount){notifCount.remove();notifCount.addEventListener("click",e=>{e.stopPropagation();notif.click();});}
 notifControl.append(notif);if(notifCount)notifControl.append(notifCount);
 /* Notifications est un autre nœud : le sortir de l'ancêtre transformé garantit
    que position:fixed et top utilisent bien le repère du viewport. */
 document.body.appendChild(notifPanel);
 function updateUtilityBarPosition(){
  if(touchLayout.matches&&nav){
   const navRect=nav.getBoundingClientRect();
   bar.style.top=Math.ceil(navRect.bottom+6)+"px";
   bar.style.right="38px";
   bar.style.left="auto";
   bar.style.transform="none";
  }else{
   bar.style.top=desktopTop;
   bar.style.right=desktopRight;
   bar.style.removeProperty("left");
   bar.style.removeProperty("transform");
  }
 }
 function updateNotificationPanelTop(){
  const barRect=bar.getBoundingClientRect();
  notifPanel.style.setProperty("--ttc-notif-panel-top",Math.max(0,barRect.bottom+10)+"px");
 }
 function syncPositions(){updateUtilityBarPosition();updateNotificationPanelTop();}
 syncPositions();
 window.addEventListener("resize",syncPositions,{passive:true});
 window.addEventListener("orientationchange",syncPositions,{passive:true});
 if(nav&&typeof ResizeObserver!=="undefined")new ResizeObserver(syncPositions).observe(nav);
 if(touchLayout.addEventListener)touchLayout.addEventListener("change",syncPositions);
 else if(touchLayout.addListener)touchLayout.addListener(syncPositions);
}
function preserveNotificationBadge(){const badge=$(".ttc-notif-control > .unread_count"),markRead=$("#notiffi_mark_as_read");if(!badge||!markRead||badge.dataset.ttcPersistenceBound)return;badge.dataset.ttcPersistenceBound="1";let lastCount=badge.textContent.trim();let clearedByMarkRead=false;const observer=new MutationObserver(()=>{const current=badge.textContent.trim();if(current){lastCount=current;clearedByMarkRead=false;}else if(lastCount&&!clearedByMarkRead){badge.textContent=lastCount;}});observer.observe(badge,{childList:true,characterData:true,subtree:true});markRead.addEventListener("click",()=>{clearedByMarkRead=true;lastCount="";badge.textContent="";});}
function bind(){const button=$("#ttc-rumours-button"),panel=$("#ttc-rumours-panel");let pointerStartedInside=false;const notifButton=$("#notiffi_button");if(notifButton)notifButton.addEventListener("click",closePanel);button.addEventListener("click",()=>{const open=panel.hidden||panel.classList.contains("is-closing");if(open){if(panelCloseTimer!==null){window.clearTimeout(panelCloseTimer);panelCloseTimer=null;}panel.classList.remove("is-closing","is-open");panel.hidden=false;panel.getBoundingClientRect();window.requestAnimationFrame(()=>{if(!panel.hidden){panel.classList.add("is-open");button.classList.add("is-active");button.setAttribute("aria-expanded","true");}});}else closePanel();});$("#ttc-rumours-fermer").addEventListener("click",closePanel);document.addEventListener("pointerdown",e=>{pointerStartedInside=panel.contains(e.target)||$(".ttc-utility-bar")?.contains(e.target);},true);document.addEventListener("click",e=>{const beganInside=pointerStartedInside;pointerStartedInside=false;if(panel.hidden||beganInside)return;if($(".ttc-utility-bar")?.contains(e.target)||panel.contains(e.target))return;closePanel();});document.addEventListener("keydown",e=>{if(e.key==="Escape")closePanel();});$("#ttc-rumours-mark-read").addEventListener("click",async()=>{if(!state.rumours.length||state.saving)return;state.saving=true;try{await saveCursor(Math.max(...state.rumours.map(r=>r.id)));render();status("Toutes les rumeurs actuelles sont marquées comme lues.",false);}catch(e){console.error("[TTC Rumeurs]",e);status(e.message,true);}finally{state.saving=false;}});$("#ttc-rumours-create").addEventListener("click",()=>editor("create",null));$("#ttc-rumours-list").addEventListener("click",async e=>{const action=e.target.closest("[data-action]");if(!action||!state.isAdmin)return;const r=state.rumours.find(x=>x.id===Number(action.dataset.id));if(!r)return;if(action.dataset.action==="edit"){try{await openEdit(r);}catch(error){console.error("[TTC Rumeurs]",error);status(error.message,true);}}if(action.dataset.action==="delete"&&window.confirm("Supprimer définitivement cette rumeur ?")){try{status("Suppression de la rumeur…",false);await deleteRumour(r);await refresh();status("La rumeur a été supprimée.",false);}catch(error){console.error("[TTC Rumeurs]",error);status(error.message,true);}}});$("#ttc-rumours-editor").addEventListener("click",e=>{if(e.target.closest('[data-action="cancel-editor"]')){$("#ttc-rumours-editor").hidden=true;$("#ttc-rumours-editor").innerHTML="";}});$("#ttc-rumours-editor").addEventListener("submit",async e=>{if(e.target.id!=="ttc-rumours-form")return;e.preventDefault();if(!state.isAdmin||state.saving)return;const form=e.target,title=$("#ttc-rumours-title",form).value.trim(),message=$("#ttc-rumours-message",form).value.trim();if(!title||!message)return;state.saving=true;try{status(form.dataset.mode==="edit"?"Modification de la rumeur…":"Publication de la rumeur…",false);if(form.dataset.mode==="edit"){const r=state.rumours.find(x=>x.id===Number(form.dataset.topicId));if(!r)throw new Error("Cette rumeur n'existe plus.");await editRumour(r,title,message);}else await createRumour(title,message);$("#ttc-rumours-editor").hidden=true;$("#ttc-rumours-editor").innerHTML="";await refresh();status("La rumeur a été enregistrée.",false);}catch(error){console.error("[TTC Rumeurs]",error);status(error.message,true);}finally{state.saving=false;}});}
function init(){if(!$("#ttc-rumours-button"))return;state.isAdmin=admin();positionBar();preserveNotificationBadge();bind();refresh();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();