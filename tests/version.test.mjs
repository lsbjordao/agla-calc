import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {APP_VERSION} from '../src/version.js';

const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');

test('a versão exibida, o cache e o pacote da Store usam o mesmo número', ()=>{
 assert.match(APP_VERSION,/^\d+\.\d+\.\d+$/);
 assert.equal(read('sw.js').match(/const CACHE='agla-shell-v([^']+)'/)[1],APP_VERSION,'sw.js: troque o nome do cache');
 assert.equal(JSON.parse(read('desktop/package.json')).version,APP_VERSION,'desktop/package.json');
 const lock=JSON.parse(read('desktop/package-lock.json'));
 assert.equal(lock.version,APP_VERSION,'desktop/package-lock.json');
 assert.equal(lock.packages[''].version,APP_VERSION,'desktop/package-lock.json (packages[""])');
});

test('o Flatpak anuncia a versão atual e usa o mesmo Electron da Store', ()=>{
 const metainfo=read('flatpak/io.github.lsbjordao.agla-calc.metainfo.xml');
 assert.equal(metainfo.match(/<release version="([^"]+)"/)[1],APP_VERSION,'metainfo.xml: acrescente um <release> no topo de <releases>');
 const electron=JSON.parse(read('desktop/package.json')).devDependencies.electron;
 const urls=[...read('flatpak/io.github.lsbjordao.agla-calc.yml').matchAll(/releases\/download\/v([^/]+)\/electron-v\1-linux-/g)];
 assert.equal(urls.length,2,'um zip do Electron para x86_64 e outro para aarch64');
 for(const [,version] of urls)assert.equal(version,electron,'flatpak/io.github.lsbjordao.agla-calc.yml: troque as URLs e os sha256 do Electron');
});

test('os pacotes de Windows e Linux registram links agla://', ()=>{
 const names=['APPX_IDENTITY_NAME','APPX_PUBLISHER','APPX_PUBLISHER_DISPLAY_NAME'],saved=names.map(name=>process.env[name]);
 try{
  for(const name of names)process.env[name]='test';
  const {protocols}=createRequire(import.meta.url)('../desktop/electron-builder.config.cjs');
  assert.deepEqual(protocols.flatMap(({schemes})=>schemes),['agla']);
 }finally{names.forEach((name,i)=>{if(saved[i]===undefined)delete process.env[name];else process.env[name]=saved[i];});}
 const desktop=read('flatpak/io.github.lsbjordao.agla-calc.desktop');
 assert.match(desktop,/^MimeType=x-scheme-handler\/agla;$/m);
 assert.match(desktop,/^Exec=agla-calculator %u$/m);
});

test('service worker installs files from the network, not from the HTTP cache',()=>{
  assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/new Request\(file,\{cache:'reload'\}\)/);
});
