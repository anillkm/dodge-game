// Minimal stand-in for D1 on top of Node's built-in SQLite.
import {DatabaseSync} from 'node:sqlite';
export function fakeD1(){const db=new DatabaseSync(':memory:');const st=(q,a=[])=>({bind:(...x)=>st(q,x),first:async()=>db.prepare(q).get(...a)??null,all:async()=>({results:db.prepare(q).all(...a)}),run:async()=>{const r=db.prepare(q).run(...a);return{meta:{changes:Number(r.changes)}}}});return{prepare:q=>st(q),batch:async l=>{const o=[];for(const s of l)o.push(await s.run());return o}}}
