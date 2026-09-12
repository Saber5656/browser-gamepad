import {HttpError} from './http.mjs';
export function object(x){if(!x||typeof x!=='object'||Array.isArray(x))throw new HttpError(400,'オブジェクトが必要です');return x;}
export function number(x,name,min,max){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw new HttpError(400,`${name} は ${min}〜${max} の有限数です`);return x;}
export function integer(x,name,min,max){number(x,name,min,max);if(!Number.isInteger(x))throw new HttpError(400,`${name} は整数です`);return x;}
export function text(x,name,min=1,max=200){if(typeof x!=='string'||x.trim().length<min||x.length>max||/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(x))throw new HttpError(400,`${name} が不正です`);return x.trim();}
export function choice(x,name,values){if(!values.includes(x))throw new HttpError(400,`${name} が不正です`);return x;}
export function bool(x,name){if(typeof x!=='boolean')throw new HttpError(400,`${name} は真偽値です`);return x;}
