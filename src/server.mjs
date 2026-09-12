import {fileURLToPath} from 'node:url';import {makeServer,json,body,launch,isMain,HttpError} from './http.mjs';import {Signaling} from './signaling.mjs';import {InputBuffer} from './input.mjs';
export function createServer({token,tls}){const hub=new Signaling(token),input=new InputBuffer();return makeServer({root:fileURLToPath(new URL('../public',import.meta.url)),token,tls,authorize:credential=>hub.principal(credential),route:async({req,res,url,principal})=>{
if(url.pathname==='/api/session'){if(req.method==='POST'){if(principal!=='producer')throw new HttpError(403,'送信側のみ');hub.reset();input.reset();}json(res,{session:hub.id,role:principal,...(principal==='producer'?{viewerToken:hub.viewer}:{}),radio:'NOT_CONNECTED'});return true;}
if(url.pathname==='/api/signals'){if(req.method==='POST')json(res,hub.send(principal,await body(req)));else json(res,hub.read(principal,Number(url.searchParams.get('after')||0)));return true;}
if(url.pathname==='/api/input'){if(req.method==='POST'){if(principal!=='producer')throw new HttpError(403,'DataChannel受信側のみがミラーできます');input.apply(await body(req));}json(res,{input:input.read(),sink:'TEST_STATE_ONLY_NOT_WII_U'});return true;}
}});}
if(isMain(import.meta.url))await launch(createServer,4104);
