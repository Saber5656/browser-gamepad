import test from 'node:test';import assert from 'node:assert/strict';import {normalize,neutral,InputBuffer} from '../src/input.mjs';
test('input: 正規化と境界',()=>{const r=normalize({...neutral(),axes:[-1,1,0,0],buttons:['A','A']});assert.deepEqual(r.buttons,['A']);});
test('input: NaN・範囲外・偽ボタンを拒否',()=>{for(const v of [{...neutral(),axes:[NaN,0,0,0]},{...neutral(),buttons:['SHELL']},{...neutral(),touch:{down:true,x:2,y:0}},{...neutral(),seq:-1}])assert.throws(()=>normalize(v));});
test('input: sequence重複と順序逆転を拒否',()=>{const b=new InputBuffer();b.apply({...neutral(),seq:2},0);assert.throws(()=>b.apply({...neutral(),seq:2},1));assert.throws(()=>b.apply({...neutral(),seq:1},1));});
test('input: タイムアウト時にボタンとタッチを必ず解放',()=>{const b=new InputBuffer(350);b.apply({...neutral(),buttons:['A'],touch:{down:true,x:.4,y:.6}},10);assert.deepEqual(b.read(200).buttons,['A']);assert.deepEqual(b.read(361).buttons,[]);assert.equal(b.read(361).touch.down,false);assert.equal(b.read(361).stale,true);});
test('input: reset後はsequenceを再開できる',()=>{const b=new InputBuffer();b.apply({...neutral(),seq:100},0);b.reset();assert.equal(b.apply(neutral(),1).stale,false);});
