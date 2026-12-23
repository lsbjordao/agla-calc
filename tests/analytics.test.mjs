import test from 'node:test';
import assert from 'node:assert/strict';
import {isPublishedSite} from '../src/analytics.js';

test('as métricas só existem no endereço publicado, nunca nos aplicativos instalados',()=>{
 assert.equal(isPublishedSite(new URL('https://lsbjordao.github.io/agla-calc/')),true);
 for(const url of ['app://agla/index.html','http://127.0.0.1:8000/','http://localhost:8000/','file:///agla/index.html','https://lsbjordao.github.io.example.org/'])assert.equal(isPublishedSite(new URL(url)),false,url);
 assert.equal(isPublishedSite(undefined),false);
});
