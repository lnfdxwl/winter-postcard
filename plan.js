'use strict';
const statusText=document.querySelector('#status');
const retry=document.querySelector('#retry');
retry.onclick=()=>location.reload();

async function decryptFile(name,key){
 const response=await fetch(name+'.bin'+(name==='arrangement-45'?'?v=50':''),{referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('download failed');
 const bytes=new Uint8Array(await response.arrayBuffer());
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:new TextEncoder().encode(name)},key,bytes.subarray(12));
}

async function attachMusic(doc,key){
 const note=doc.querySelector('#audio-status');
 note.textContent='正在载入试听音乐…';
 try{
  const data=await decryptFile('arrangement-music-45',key);
  const audio=doc.querySelector('audio');
  audio.src=URL.createObjectURL(new Blob([data],{type:'audio/mp4'}));
  audio.hidden=false;
  doc.querySelectorAll('button[data-at]').forEach(b=>b.disabled=false);
  note.remove();
 }catch{
  note.textContent='试听音乐加载中断。';
  const button=doc.createElement('button');
  button.textContent='重新加载音乐';
  button.onclick=()=>attachMusic(doc,key);
  note.append(button);
 }
}

async function openPlan(){
 const fragment=new URLSearchParams(location.hash.slice(1)).get('k');
 if(!fragment||!/^[A-Za-z0-9_-]{43}$/.test(fragment)){
  statusText.textContent='请使用聊天里收到的完整编排清单链接。';return;
 }
 try{
  const raw=Uint8Array.from(atob(fragment.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  const data=await decryptFile('arrangement-45',key);
  const frame=document.createElement('iframe');
  frame.title='驯鹿舞曲画面与歌词编排清单';
  frame.allow='autoplay';
  frame.onload=()=>{
   const doc=frame.contentDocument;
   if(!doc?.querySelector('#audio-status'))return;
   document.querySelector('main').hidden=true;
   attachMusic(doc,key);
  };
  frame.src=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}));
  document.body.append(frame);
 }catch{
  statusText.textContent='清单未能打开。请检查网络，并确认使用的是完整编排清单链接。';
  retry.hidden=false;
 }
}
window.addEventListener('hashchange',()=>location.reload());
openPlan();
