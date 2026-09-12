export const $=id=>document.getElementById(id);
const fragment=new URLSearchParams(location.hash.slice(1));
let token=fragment.get('token')||sessionStorage.getItem('lab-token')||'';
if(fragment.has('token')){sessionStorage.setItem('lab-token',token);history.replaceState(null,'',location.pathname+location.search);}
if($('token'))$('token').value=token;
export function getToken(){return token;}
export function setToken(v){token=v;sessionStorage.setItem('lab-token',v);if($('token'))$('token').value=v;}
export async function api(path,data,method){
 const response=await fetch(path,{method:method||(data===undefined?'GET':'POST'),headers:{Authorization:`Bearer ${token}`,...(data===undefined?{}:{'Content-Type':'application/json'})},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store'});
 const result=await response.json();if(!response.ok)throw new Error(`${response.status}: ${result.error||'通信エラー'}`);return result;
}
export function error(e){if($('error'))$('error').textContent=e instanceof Error?e.message:String(e);}
export function safe(fn){return (...args)=>Promise.resolve().then(()=>fn(...args)).catch(error);}
export function connect(fn){$('connect').onclick=safe(async()=>{setToken($('token').value.trim());await fn();$('connection').textContent='接続済み';error('');});if(token)$('connect').click();}
export function download(name,bytes,type='application/octet-stream'){const u=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
export function link(path,credential=token){return `${location.origin}${path}#token=${encodeURIComponent(credential)}`;}
export function poll(fn,ms=250){let dead=false;const loop=async()=>{if(dead)return;try{await fn();}catch(e){error(e);}if(!dead)setTimeout(loop,ms);};loop();return ()=>{dead=true;};}
export function coordinates(e,canvas){const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};}
