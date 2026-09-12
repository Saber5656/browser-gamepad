import {object,number,integer,bool,choice} from './validation.mjs';import {HttpError} from './http.mjs';
export const BUTTONS=['A','B','X','Y','L','R','ZL','ZR','PLUS','MINUS','UP','DOWN','LEFT','RIGHT','LS','RS','HOME'];
export function normalize(raw){object(raw);const seq=integer(raw.seq,'seq',0,Number.MAX_SAFE_INTEGER);if(!Array.isArray(raw.buttons)||raw.buttons.length>BUTTONS.length)throw new HttpError(400,'buttonsが不正です');const buttons=[...new Set(raw.buttons.map(x=>choice(x,'button',BUTTONS)))];if(!Array.isArray(raw.axes)||raw.axes.length!==4)throw new HttpError(400,'axesは4要素です');const axes=raw.axes.map(x=>number(x,'axis',-1,1));object(raw.touch);const touch={down:bool(raw.touch.down,'touch.down'),x:number(raw.touch.x,'touch.x',0,1),y:number(raw.touch.y,'touch.y',0,1)};return {version:1,seq,buttons,axes,touch};}
export function neutral(seq=0){return {version:1,seq,buttons:[],axes:[0,0,0,0],touch:{down:false,x:0,y:0}};}
export class InputBuffer{
 constructor(ttl=350){this.ttl=ttl;this.lastSeq=-1;this.at=-Infinity;this.value=neutral();}
 apply(frame,now=Date.now()){const value=normalize(frame);if(value.seq<=this.lastSeq)throw new HttpError(409,'重複または古い入力です');this.lastSeq=value.seq;this.value=value;this.at=now;return this.read(now);}
 release(){this.value=neutral(Math.max(0,this.lastSeq));this.at=-Infinity;}
 read(now=Date.now()){const stale=now-this.at>this.ttl;return{...structuredClone(stale?neutral(Math.max(0,this.lastSeq)):this.value),stale,ageMs:Number.isFinite(this.at)?Math.max(0,now-this.at):null};}
 reset(){this.lastSeq=-1;this.release();}
}
