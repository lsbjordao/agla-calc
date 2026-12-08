import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {EventEmitter} from 'node:events';
import vm from 'node:vm';

test('Electron entrega a fila somente ao renderer esperado após handshake',async()=>{
 const app=new EventEmitter(),ipcMain=new EventEmitter(),sent=[];
 app.requestSingleInstanceLock=()=>true;
 app.whenReady=()=>Promise.resolve();
 app.getPath=()=>'/path-that-does-not-exist';
 app.quit=()=>{};
 let win;
 class Window extends EventEmitter{
  static getAllWindows(){return win?[win]:[];}
  constructor(){
   super();win=this;
   this.webContents=new EventEmitter();
   this.webContents.mainFrame={url:'app://agla/index.html'};
   this.webContents.send=(channel,value)=>sent.push([channel,value]);
   this.webContents.setWindowOpenHandler=()=>{};
   this.webContents.setZoomFactor=()=>{};
  }
  once(...args){return super.once(...args);}
  loadURL(){}
  isDestroyed(){return false;}
  isMinimized(){return false;}
  focus(){}
 }
 const electron={app,ipcMain,BrowserWindow:Window,Menu:{setApplicationMenu(){}},nativeTheme:{shouldUseDarkColors:false},protocol:{registerSchemesAsPrivileged(){},handle(){}},net:{},shell:{}};
 const realRequire=createRequire(new URL('../desktop/main.js',import.meta.url));
 const source=readFileSync(new URL('../desktop/main.js',import.meta.url),'utf8');
 const first='agla://matrices/inv?v=1&a=1';
 vm.runInNewContext(source,{require:name=>name==='electron'?electron:realRequire(name),__dirname:'/app',process:{argv:['electron',first]},URL,Buffer,Response});
 await new Promise(resolve=>setImmediate(resolve));
 const second='agla://vectors/dot?v=1&a=1&b=2';
 app.emit('second-instance',{},['electron',second]);
 assert.equal(sent.length,0);
 ipcMain.emit('agla:ready',{sender:win.webContents,senderFrame:{url:'app://agla/index.html'}});
 assert.equal(sent.length,0);
 win.webContents.mainFrame.url='https://example.org/';
 ipcMain.emit('agla:ready',{sender:win.webContents,senderFrame:win.webContents.mainFrame});
 assert.equal(sent.length,0);
 win.webContents.mainFrame.url='app://agla/index.html';
 ipcMain.emit('agla:ready',{sender:win.webContents,senderFrame:win.webContents.mainFrame});
 assert.deepEqual(sent,[['agla:open',first],['agla:open',second]]);
 app.emit('second-instance',{},['electron','agla://user@matrices/inv?v=1&a=1']);
 assert.deepEqual(sent.at(-1),['agla:open','invalid']);
 win.webContents.emit('did-start-loading');
 app.emit('second-instance',{},['electron',first]);
 assert.equal(sent.length,3);
 ipcMain.emit('agla:ready',{sender:win.webContents,senderFrame:win.webContents.mainFrame});
 assert.deepEqual(sent.at(-1),['agla:open',first]);
});
