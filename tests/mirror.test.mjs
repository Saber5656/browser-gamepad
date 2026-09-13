import test from 'node:test';import assert from 'node:assert/strict';
import {neutralPad,validateMirror,ALLOWED_MIRROR_BUTTONS} from '../public/mirror.mjs';

test('mirror: neutralPad は毎回独立したオブジェクトを返す',()=>{const a=neutralPad(),b=neutralPad();a.buttons.push('A');a.touch.down=true;assert.deepEqual(b,{buttons:[],axes:[0,0,0,0],touch:{down:false,x:0,y:0}});});

test('mirror: 正常な入力を受理する',()=>{const v={version:1,seq:1,buttons:['A'],axes:[0,0,0,0],touch:{down:true,x:.5,y:.5}};assert.equal(validateMirror(v,-1),true);});

test('mirror: 許可外ボタン・範囲外axes・範囲外touchを拒否',()=>{const base={version:1,seq:1,axes:[0,0,0,0],touch:{down:false,x:0,y:0}};assert.equal(validateMirror({...base,buttons:['HOME']},-1),false);assert.equal(validateMirror({...base,buttons:[],axes:[0,0,0,2]},-1),false);assert.equal(validateMirror({...base,buttons:[],touch:{down:false,x:1.5,y:0}},-1),false);assert.equal(validateMirror({...base,buttons:[]},-1),true);});

test('mirror: 重複・過去のseqと過大なbuttons配列を拒否',()=>{const base={version:1,seq:5,buttons:[],axes:[0,0,0,0],touch:{down:false,x:0,y:0}};assert.equal(validateMirror(base,5),false);assert.equal(validateMirror(base,10),false);assert.equal(validateMirror({...base,buttons:new Array(18).fill('A')},4),false);});

test('mirror: ALLOWED_MIRROR_BUTTONS はMVP UIのA/B/方向キーのみ',()=>{assert.deepEqual([...ALLOWED_MIRROR_BUTTONS].sort(),['A','B','DOWN','LEFT','RIGHT','UP']);});
