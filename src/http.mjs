import http from 'node:http';
import https from 'node:https';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function equalToken(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x=Buffer.from(a), y=Buffer.from(b);
  return x.length === y.length && x.length > 0 && timingSafeEqual(x,y);
}
export function bearer(req) { return (req.headers.authorization || '').replace(/^Bearer /, ''); }
export function json(res, data, status=200) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(data));
}
export async function body(req, limit=65536) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) throw new HttpError(415,'application/json が必要です');
  const declared=Number(req.headers['content-length']||0);
  if (declared>limit) throw new HttpError(413,'リクエストが大きすぎます');
  let chunks=[], size=0;
  for await (const c of req) { size+=c.length; if(size>limit) throw new HttpError(413,'リクエストが大きすぎます'); chunks.push(c); }
  let value; try { value=JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new HttpError(400,'不正なJSONです'); }
  if(!value || typeof value!=='object' || Array.isArray(value)) throw new HttpError(400,'JSONオブジェクトが必要です');
  return value;
}
const MIME={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.wasm':'application/wasm','.svg':'image/svg+xml','.json':'application/json'};
export function makeServer({root,token,route,authorize,tls}) {
  if(typeof token!=='string'||token.length<16) throw new Error('トークンは16文字以上必要です');
  const staticRoot=resolve(root); const rates=new Map();
  const handler=async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'");
    try {
      if(!req.headers.host) throw new HttpError(400,'Hostが必要です');
      const scheme=req.socket.encrypted?'https':'http';
      const base=`${scheme}://${req.headers.host}`;
      const u=new URL(req.url,base);
      // Local-only bindings reject DNS-rebinding hostnames.
      if(['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.localAddress)) {
        if(!['127.0.0.1','localhost','[::1]'].includes(u.hostname)) throw new HttpError(403,'Hostを拒否しました');
      }
      if(req.headers.origin && req.headers.origin !== base) throw new HttpError(403,'異なるOriginを拒否しました');
      if(u.pathname.startsWith('/api/')) {
        const now=Date.now(),key=req.socket.remoteAddress;
        let rate=rates.get(key); if(!rate||now-rate.time>5000){rate={time:now,n:0};rates.set(key,rate);}
        if(++rate.n>300) throw new HttpError(429,'しばらく待って再試行してください');
        if(rates.size>2048) for(const[k,v]of rates)if(now-v.time>5000)rates.delete(k);
        const credential=bearer(req);
        const principal=authorize ? authorize(credential,u,req) : equalToken(credential,token)?'admin':null;
        if(!principal) throw new HttpError(401,'接続トークンを確認してください');
        const matched=await route({req,res,url:u,principal,credential});
        if(!matched && !res.writableEnded) throw new HttpError(404,'APIが見つかりません');
        return;
      }
      if(!['GET','HEAD'].includes(req.method)) throw new HttpError(405,'GET/HEADのみです');
      let pathname; try{pathname=decodeURIComponent(u.pathname);}catch{throw new HttpError(400,'不正なパスです');}
      const p=resolve(staticRoot,'.'+(pathname==='/'?'/index.html':pathname));
      if(p!==staticRoot&&!p.startsWith(staticRoot+sep)) throw new HttpError(403,'パスを拒否しました');
      let actual,bytes;try{actual=await realpath(p);if(!actual.startsWith(staticRoot+sep))throw new HttpError(403,'シンボリックリンクを拒否しました');bytes=await readFile(actual);}catch(e){if(e instanceof HttpError)throw e;throw new HttpError(404,'ファイルがありません');}
      res.writeHead(200,{'Content-Type':MIME[extname(p)]||'application/octet-stream'});res.end(req.method==='HEAD'?undefined:bytes);
    }catch(e){if(!res.headersSent)json(res,{error:e instanceof HttpError?e.message:'内部エラーです。ローカルログを確認してください'},e.status||500);else res.end();if(!(e instanceof HttpError))console.error(e);}
  };
  const server=tls?https.createServer(tls,handler):http.createServer(handler);
  server.requestTimeout=15000;server.headersTimeout=10000;
  return server;
}
export async function launch(factory,port){
  const host=process.env.HOST||'127.0.0.1';
  if(!['127.0.0.1','localhost','::1'].includes(host)&&(!process.env.LAB_TOKEN||process.env.LAB_TOKEN.length<16))throw new Error('LAN公開には16文字以上のLAB_TOKENを明示してください');
  const token=process.env.LAB_TOKEN||randomBytes(24).toString('hex');
  let tls;if(process.env.TLS_CERT||process.env.TLS_KEY){if(!process.env.TLS_CERT||!process.env.TLS_KEY)throw new Error('TLS_CERTとTLS_KEYを両方指定してください');tls={cert:await readFile(process.env.TLS_CERT),key:await readFile(process.env.TLS_KEY)};}
  const server=await factory({token,tls});
  const chosen=Number(process.env.PORT||port);if(!Number.isInteger(chosen)||chosen<1||chosen>65535)throw new Error('PORTが不正です');
  server.listen(chosen,host,()=>console.log(`OPEN ${tls?'https':'http'}://${host.includes(':')?'['+host+']':host}:${server.address().port}/#token=${token}\nLAN公開・実機変更は自動実行しません。終了: Ctrl+C`));
  const stop=()=>{server.close();server.closeAllConnections();};
  process.once('SIGINT',stop);process.once('SIGTERM',stop);return server;
}
export function isMain(url){return process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===url;}
