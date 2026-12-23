/**
 * Google Tag Manager da versão web: só no endereço publicado e só depois que a pessoa aceita.
 * Os aplicativos da Store e do Flatpak abrem em app://agla e nunca passam da verificação de endereço.
 * A escolha é a mesma da página de questões, que fica no mesmo endereço.
 */
import {isEnglish} from './i18n.js';

const KEY='lsbjordao-analytics',OLD_KEY='gaal-analytics';
export const isPublishedSite=place=>place?.protocol==='https:'&&place.hostname==='lsbjordao.github.io';

// Uma recusa antiga na página de questões continua valendo.
const read=()=>{try{return localStorage.getItem(KEY)||(localStorage.getItem(OLD_KEY)==='no'?'no':null);}catch{return null;}};
const save=value=>{try{localStorage.setItem(KEY,value);localStorage.removeItem(OLD_KEY);}catch{}};

function start(){
 if(window.dataLayer)return;
 window.dataLayer=[{'gtm.start':Date.now(),event:'gtm.js'}];
 const tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtm.js?id=GTM-PT2RNSMJ';
 document.head.append(tag);
}
function clearCookies(){
 for(const cookie of document.cookie.split(';')){
  const name=cookie.split('=')[0].trim();if(!/^_ga/.test(name))continue;
  for(const domain of ['',`; domain=${location.hostname}`])for(const path of ['/','/agla-calc/','/gaal-questoes/'])document.cookie=`${name}=; max-age=0; path=${path}${domain}`;
 }
}
function choose(value){
 save(value);document.querySelector('.cookie-notice')?.remove();
 if(value==='yes')start();
 else if(window.dataLayer||/(^|;\s*)_ga/.test(document.cookie)){clearCookies();location.reload();}
}
function ask(){
 if(document.querySelector('.cookie-notice'))return;
 const box=document.createElement('section'),text=document.createElement('p'),more=document.createElement('a'),actions=document.createElement('div');
 box.className='cookie-notice';box.setAttribute('aria-label',isEnglish?'Cookie notice':'Aviso de cookies');
 more.href='./privacy.html';more.textContent=isEnglish?'Learn more':'Saiba mais';
 text.append(isEnglish?'May we use Google Analytics cookies to see how the web calculator and the questions are used and improve them? Everything works either way. ':'Podemos usar cookies do Google Analytics para saber como a calculadora web e as questões são usadas e melhorá-las? Tudo funciona do mesmo jeito se você recusar. ',more);
 for(const [value,label] of [['no',isEnglish?'Decline':'Recusar'],['yes',isEnglish?'Accept':'Aceitar']]){
  const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>choose(value);actions.append(button);
 }
 box.append(text,actions);document.body.append(box);
}

if(isPublishedSite(globalThis.location)){
 const privacy=document.getElementById('privacy-link');
 if(privacy){privacy.textContent=isEnglish?'Privacy':'Privacidade';privacy.hidden=false;}
 const buttons=document.querySelectorAll('[data-cookie-choice]');
 for(const button of buttons){button.hidden=false;button.onclick=ask;}
 if(read()==='yes')start();
 // Na política de privacidade o aviso só aparece pelo botão.
 else if(!read()&&!buttons.length)ask();
}
