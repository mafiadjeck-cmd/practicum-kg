(() => {
'use strict';

const K='praktikum-admin-draft-v3',H='praktikum-admin-history-v3';
const API='https://praktikum-cms-api.onrender.com';
let original='',baseDoc,baseData,state;
const titles={course:'Курс и контакты',groups:'Ближайшие группы',texts:'Тексты страницы',photos:'Фотографии',videos:'Видео',library:'Библиотека',trainer:'Тренажёр',stats:'Статистика',history:'История и копии'};
const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',2200)}
function currentText(key,text){
  if(key==='text-109'&&text==='1,5 месяца')return '1 месяц';
  if(key==='text-110'&&text==='1,5 ай')return '1 ай';
  if(key==='text-009'&&text==='Бухучёт, 1С и налоги с нуля за 1,5 месяца')return 'Бухучёт, 1С и налоги с нуля.';
  if(key==='text-010'&&text==='Бухгалтердик эсеп, 1С жана салыктар — нөлдөн баштап 1,5 айда')return 'Бухгалтердик эсеп, 1С жана салыктар — нөлдөн баштап.';
  return text;
}
function plainFrom(el){return el.innerHTML.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ')}
function toHtml(s){return esc(s).replace(/\n/g,'<br>')}
function snapshot(label){let a=JSON.parse(localStorage.getItem(H)||'[]');a.unshift({label,date:new Date().toLocaleString('ru-RU'),state:JSON.parse(JSON.stringify(state))});localStorage.setItem(H,JSON.stringify(a.slice(0,10)));renderHistory()}
function readDraft(){try{return JSON.parse(localStorage.getItem(K)||'null')}catch{return null}}
function currentSettings(){return {whatsapp:$('whatsapp').value.trim(),phone:$('phone').value.trim(),phoneLabel:$('phoneLabel').value.trim(),address:$('address').value.trim(),addressKy:$('addressKy').value.trim(),instagram:$('instagram').value.trim(),threads:$('threads').value.trim()}}
function syncContacts(){state.settings=currentSettings()}
function fillContacts(){state.settings=PraktikumContacts.upgradeSettings(state.settings);for(const k of ['whatsapp','phone','phoneLabel','address','addressKy','instagram','threads']) $(k).value=state.settings[k]||''}
function renderTexts(){for(const key of ['text-009','text-010','text-109','text-110']){if(key in state.texts)state.texts[key]=currentText(key,state.texts[key]);}const q=$('textSearch').value.toLowerCase();const wrap=$('textList');wrap.innerHTML='';Object.keys(state.texts).sort().forEach(k=>{const v=state.texts[k];if(q&&!(`${k} ${v}`.toLowerCase().includes(q)))return;const lang=k.endsWith('ru')?'RU':k.endsWith('ky')?'KG':'';const row=document.createElement('div');row.className='textrow';row.innerHTML=`<div class="key">${esc(k)}<div class="lang">${lang}</div></div><textarea data-key="${esc(k)}" class="fieldText" style="width:100%;min-height:70px;border:1px solid #cbd4df;border-radius:7px;padding:10px;font:14px Arial">${esc(v)}</textarea>`;wrap.appendChild(row)});wrap.querySelectorAll('[data-key]').forEach(e=>e.oninput=()=>state.texts[e.dataset.key]=e.value)}
function renderPhotos(){const imgs=[...baseDoc.querySelectorAll('img')];$('photoGrid').innerHTML='';imgs.forEach((im,i)=>{const c=document.createElement('div');c.className='photoCard';const src=state.photos[i]||im.getAttribute('src');c.innerHTML=`<img src="${esc(src)}" alt=""><b>${esc(im.alt||`Изображение ${i+1}`)}</b><div class="mini">№ ${i+1}</div><input type="file" accept="image/jpeg,image/png,image/webp" data-photo="${i}" style="margin-top:10px;width:100%"><button class="btn" data-reset-photo="${i}" style="margin-top:8px">Сбросить</button>`;$('photoGrid').appendChild(c)});document.querySelectorAll('[data-photo]').forEach(inp=>inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>3*1024*1024)return toast('Выберите JPG, PNG или WebP до 3 МБ');const r=new FileReader;r.onload=()=>{state.photos[inp.dataset.photo]=r.result;renderPhotos()};r.readAsDataURL(f)});document.querySelectorAll('[data-reset-photo]').forEach(b=>b.onclick=()=>{delete state.photos[b.dataset.resetPhoto];renderPhotos()})}
function renderResources(){const w=$('resourceList');w.innerHTML='';state.resources.forEach((r,i)=>{const c=document.createElement('div');c.className='jsonCard';c.innerHTML=`<h3>${i+1}. ${esc(r.title?.ru||r.id)}</h3><div class="grid"><div class="field"><label>Название RU</label><input data-r="${i}" data-p="title.ru" value="${esc(r.title?.ru)}"></div><div class="field"><label>Название KG</label><input data-r="${i}" data-p="title.ky" value="${esc(r.title?.ky)}"></div><div class="field"><label>Источник</label><input data-r="${i}" data-p="source" value="${esc(r.source)}"></div><div class="field"><label>URL</label><input data-r="${i}" data-p="url" value="${esc(r.url)}"></div><div class="field"><label>Статус</label><select data-r="${i}" data-p="status"><option value="published" ${r.status==='published'?'selected':''}>published</option><option value="draft" ${r.status==='draft'?'selected':''}>draft</option></select></div></div>`;w.appendChild(c)});w.querySelectorAll('[data-r]').forEach(e=>e.onchange=()=>{let o=state.resources[+e.dataset.r];let [a,b]=e.dataset.p.split('.');if(b){o[a]=o[a]||{};o[a][b]=e.value}else o[a]=e.value})}
function renderQuestions(){const w=$('questionList');w.innerHTML='';state.questions.forEach((q,i)=>{const c=document.createElement('div');c.className='jsonCard';const opts=(q.options||[]).map((o,j)=>`<div class="field"><label>Вариант ${j+1} · RU</label><input data-q="${i}" data-opt="${j}" data-lang="ru" value="${esc(o.ru)}"></div><div class="field"><label>Вариант ${j+1} · KG</label><input data-q="${i}" data-opt="${j}" data-lang="ky" value="${esc(o.ky)}"></div>`).join('');c.innerHTML=`<h3>${i+1}. ${esc(q.id)}</h3><div class="grid"><div class="field"><label>Заголовок RU</label><textarea data-q="${i}" data-p="title.ru">${esc(q.title?.ru)}</textarea></div><div class="field"><label>Заголовок KG</label><textarea data-q="${i}" data-p="title.ky">${esc(q.title?.ky)}</textarea></div><div class="field"><label>Вопрос RU</label><textarea data-q="${i}" data-p="prompt.ru">${esc(q.prompt?.ru)}</textarea></div><div class="field"><label>Вопрос KG</label><textarea data-q="${i}" data-p="prompt.ky">${esc(q.prompt?.ky)}</textarea></div>${opts}<div class="field"><label>Правильный вариант</label><select data-q="${i}" data-answer>${(q.options||[]).map((_,j)=>`<option value="${j}" ${q.answer===j?'selected':''}>${j+1}</option>`).join('')}</select></div></div>`;w.appendChild(c)});w.querySelectorAll('[data-p]').forEach(e=>e.onchange=()=>{let q=state.questions[+e.dataset.q];let [a,b]=e.dataset.p.split('.');q[a]=q[a]||{};q[a][b]=e.value});w.querySelectorAll('[data-opt]').forEach(e=>e.onchange=()=>state.questions[+e.dataset.q].options[+e.dataset.opt][e.dataset.lang]=e.value);w.querySelectorAll('[data-answer]').forEach(e=>e.onchange=()=>state.questions[+e.dataset.q].answer=+e.value)}
function renderGroupEditor(){
  const wrapper=$('groupList');
  wrapper.replaceChildren();
  if(!state.groups.length){
    const empty=document.createElement('p');
    empty.className='hint';
    empty.textContent='Групп пока нет. Сайт показывает программы и кнопку «Узнать о наборе».';
    wrapper.append(empty);
    return;
  }
  state.groups.forEach((group,index)=>{
    const card=document.createElement('div');
    card.className='jsonCard';
    const heading=document.createElement('h3');
    const setHeading=()=>heading.textContent=(index+1)+'. '+(PraktikumGroups.programs[group.program]?.title.ru||'Новая группа');
    setHeading();
    const grid=document.createElement('div');
    grid.className='grid';
    function field(label,key,type,choices){
      const wrap=document.createElement('label');
      wrap.className='field';
      const input=document.createElement(choices?'select':'input');
      if(choices){
        for(const [value,name] of choices)input.add(new Option(name,value));
      }else{
        input.type=type;
        if(key==='price'){input.inputMode='numeric';input.maxLength=7;input.placeholder='Сом';}
        if(key.startsWith('schedule')){input.maxLength=140;input.placeholder=key.endsWith('Ru')?'Пн, ср, пт · 18:00–20:00':'Дүйш., шарш., жума · 18:00–20:00';}
      }
      input.value=group[key]||'';
      input.addEventListener(choices?'change':'input',()=>{
        group[key]=input.value;
        if(key==='program')setHeading();
      });
      wrap.append(label,input);
      return wrap;
    }
    const labels=map=>Object.entries(map).map(([key,value])=>[key,value.title?.ru||value.ru]);
    grid.append(
      field('Программа','program','',labels(PraktikumGroups.programs)),
      field('Дата первого занятия','start','date'),
      field('Формат','format','',labels(PraktikumGroups.formats)),
      field('Преподаватель','teacher','',[['','Выберите преподавателя'],...labels(PraktikumGroups.teachers)]),
      field('Дни и время · RU','scheduleRu','text'),
      field('Дни и время · KG','scheduleKy','text'),
      field('Стоимость, сом','price','text'),
      field('Статус','status','',[['draft','Черновик'],['published','Показывать на сайте']])
    );
    const remove=document.createElement('button');
    remove.className='btn danger';
    remove.type='button';
    remove.textContent='Убрать группу';
    remove.onclick=()=>{
      if(confirm('Убрать группу из черновика?')){
        state.groups.splice(index,1);
        renderGroupEditor();
      }
    };
    card.append(heading,grid,remove);
    wrapper.append(card);
  });
}
$('addGroup').onclick=()=>{
  state.groups.unshift({program:'basics',start:'',format:'onsite',teacher:'',scheduleRu:'',scheduleKy:'',price:'',status:'draft'});
  renderGroupEditor();
  $('groupList').querySelector('select').focus();
};
function validateGroups(){
  return state.groups.flatMap((group,index)=>{
    if(group.status!=='published')return [];
    if(!PraktikumGroups.validGroup(group)){
      throw new Error('Заполните дату, формат, преподавателя, цену и часы на двух языках для группы № '+(index+1)+'.');
    }
    return [{...group,scheduleRu:group.scheduleRu.trim(),scheduleKy:group.scheduleKy.trim(),price:String(group.price).trim()}];
  });
}

function renderVideos(){
  const list=$('videoList');
  list.replaceChildren();
  const videos=state.videos??=[];
  if(!videos.length){const empty=document.createElement('p');empty.className='hint';empty.textContent='Видео пока нет.';list.append(empty);return;}
  videos.forEach((video,index)=>{
    const card=document.createElement('div');
    card.className='jsonCard';
    const title=document.createElement('h3');
    title.textContent=video.title||'Новое видео';
    const grid=document.createElement('div');grid.className='grid';
    const field=(label,key,type)=>{
      const wrap=document.createElement('label');wrap.className='field';
      const input=document.createElement('input');input.type=type;input.value=video[key]||'';
      input.addEventListener('input',()=>{video[key]=input.value;if(key==='title')title.textContent=input.value||'Новое видео';});
      wrap.append(label,input);return wrap;
    };
    const visibility=document.createElement('label');visibility.className='field';
    const status=document.createElement('select');
    for(const [value,label] of [['draft','Черновик'],['published','Показывать на сайте']]){const option=document.createElement('option');option.value=value;option.textContent=label;status.append(option);}
    status.value=video.status;status.addEventListener('change',()=>video.status=status.value);
    visibility.append('Статус',status);
    const placement=document.createElement('label');
    placement.className='field';
    const placementSelect=document.createElement('select');
    placementSelect.add(new Option('Раздел «Видео»','gallery'));
    placementSelect.add(new Option('Открытый мини-урок по 1С','lesson'));
    placementSelect.add(new Option('Разбор ЭСФ 2.0','esf'));
    placementSelect.value=video.placement||'gallery';
    placementSelect.addEventListener('change',()=>video.placement=placementSelect.value);
    placement.append('Размещение',placementSelect);
    grid.append(field('Название','title','text'),field('Название KG · по желанию','titleKy','text'),field('Ссылка на видео','url','url'),visibility,placement);
    const remove=document.createElement('button');remove.type='button';remove.className='btn danger';remove.textContent='Убрать видео';
    remove.onclick=()=>{if(confirm('Убрать видео из черновика?')){videos.splice(index,1);renderVideos();}};
    card.append(title,grid,remove);list.append(card);
  });
}
$('addVideo').onclick=()=>{state.videos.unshift({title:'',titleKy:'',url:'',status:'draft'});renderVideos();$('videoList').querySelector('input').focus();};
function renderHistory(){const a=JSON.parse(localStorage.getItem(H)||'[]');$('historyList').innerHTML=a.length?a.map((x,i)=>`<div class="historyItem"><div><b>${esc(x.label)}</b><div class="mini">${esc(x.date)}</div></div><button class="btn" data-restore="${i}">Восстановить</button></div>`).join(''):'<p class="hint">История пока пуста.</p>';document.querySelectorAll('[data-restore]').forEach(b=>b.onclick=()=>{const saved=a[+b.dataset.restore].state;state={...saved,groups:saved.groups||baseData.groups||[]};fillContacts();renderTexts();renderPhotos();renderGroupEditor();renderVideos();renderResources();renderQuestions();toast('Копия восстановлена')})}
function replaceAllSafe(s,a,b){return a?s.split(a).join(b):s}
// Session credentials live only in this page's closure.
try {sessionStorage.removeItem('praktikum-publish-key')}catch{}
let bearer='',timer,revision='',template='';
function lock(message=''){
  clearTimeout(timer);
  const old=bearer;bearer='';
  $('previewDialog').close();$('previewFrame').removeAttribute('srcdoc');
  $('app').hidden=true;$('login').hidden=false;$('loginNote').textContent=message;
  $('password').value='';$('password').focus();
  if(old)fetch(API+'/admin/logout',{method:'POST',credentials:'omit',redirect:'error',headers:{Authorization:'Bearer '+old},keepalive:true}).catch(()=>{});
}
window.addEventListener('pagehide',()=>lock());
$('logout').onclick=()=>{lock();location.reload()};
function adminKey(){return bearer}
async function editorRead(previous=false){
  const r=await fetch(API+'/admin/content'+(previous?'?previous=1':''),{headers:{Authorization:'Bearer '+bearer},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
  if(r.status===401){lock('Войдите заново');throw Error('Требуется вход')}
  if(!r.ok)throw Error('Не удалось загрузить данные. Повторите позже.');
  return r.json()
}
$('login').onsubmit=async e=>{
  e.preventDefault();
  const button=$('enter');
  if(button.disabled||window.top!==window.self)return;
  button.disabled=true;$('loginNote').textContent='Проверяю доступ…';
  try{
    const request=fetch(API+'/admin/session',{method:'POST',headers:{'X-Admin-Key':$('password').value},credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(60000)});
    $('password').value='';
    const r=await request;
    if(!r.ok)throw Error(r.status===429?'Слишком много попыток. Попробуйте позднее.':r.status===401?'Неверный пароль.':'Сервис временно недоступен.');
    const session=await r.json();
    if(!session.token)throw Error('Обновите страницу.');
    bearer=session.token;
    timer=setTimeout(()=>lock('Время сеанса истекло. Войдите снова, чтобы продолжить.'),session.expiresIn);
    if(!state){
      const [current,base]=await Promise.all([editorRead(),fetch('../base.html',{cache:'no-store',redirect:'error'})]);
      if(!base.ok)throw Error('Не удалось загрузить шаблон.');
      template=await base.text();revision=current.version;
      applySource(current.html,true);
      $('previous').hidden=!current.previous;
    }
    if(bearer){$('login').hidden=true;$('app').hidden=false}
  }catch(err){if($('app').hidden)state=null;lock(err.message||'Ошибка входа')}
  finally{button.disabled=false;$('password').value=''}
};
$('previous').onclick=async()=>{
  if(!confirm('Открыть предыдущую версию с сервера вместо текущего черновика? На сайте она появится только после публикации.'))return;
  try{const {html}=await editorRead(true);if(!bearer)return;applySource(html,false);toast('Открыта предыдущая версия. Проверьте её перед публикацией.')}catch(err){toast(err.message)}
};
$('closePreview').onclick=()=>$('previewDialog').close();
$('previewDialog').onclose=()=>$('previewFrame').removeAttribute('srcdoc');
if(window.top!==window.self) document.body.replaceChildren();
else $('password').focus();

function num(v){return Number(v||0).toLocaleString('ru-RU')}
function ranks(id,arr){$(id).innerHTML=(arr&&arr.length)?arr.map(x=>`<div class="rank"><b>${esc(x.name)}</b><span>${num(x.value)}</span></div>`).join(''):'<div class="mini">Пока нет данных</div>'}
async function loadStats(){const key=adminKey();if(!key)return;$('statsStatus').textContent='Загружаю статистику…';try{const r=await fetch(API+'/stats?days='+$('statsDays').value,{headers:{Authorization:'Bearer '+key},redirect:'error',cache:'no-store'});if(r.status===401||r.status===429){lock('Требуется повторный вход');throw new Error(r.status===429?'Слишком много неверных попыток. Попробуйте позже.':'Неверный пароль админки')}if(!r.ok)throw new Error('Не удалось загрузить статистику');const j=await r.json(),t=j.totals||{};$('stViews').textContent=num(t.page_view);$('stUnique').textContent=num(j.uniqueVisitors);$('stWhatsApp').textContent=num(t.whatsapp_click);$('stPhone').textContent=num(t.phone_click);$('stInstagram').textContent=num(t.instagram_click);$('stCta').textContent=num(t.cta_click);$('statsDaily').innerHTML=(j.daily||[]).slice().reverse().map(d=>`<tr><td>${esc(d.date)}</td><td>${num(d.uniqueVisitors)}</td><td>${num(d.page_view)}</td><td>${num(d.whatsapp_click)}</td><td>${num(d.phone_click)}</td></tr>`).join('');ranks('statsSources',j.sources);ranks('statsDevices',j.devices);ranks('statsLangs',j.langs);$('statsStatus').textContent='Данные обновлены: '+new Date().toLocaleString('ru-RU')}catch(e){$('statsStatus').textContent=e.message||'Ошибка статистики';toast(e.message||'Ошибка статистики')}}
function buildHtml(){syncContacts();const d=new DOMParser().parseFromString(template,'text/html');d.querySelectorAll('[data-content-key]').forEach(e=>{const k=e.dataset.contentKey;if(state.texts[k]!==undefined)e.innerHTML=toHtml(currentText(k,state.texts[k]))});const sd=d.getElementById('site-data');const data=JSON.parse(sd.textContent);data.settings={...data.settings,...state.settings};data.resources=state.resources;data.questions=state.questions;data.groups=validateGroups();data.videos=PraktikumVideoEditor.replaceVideos(d,state.videos||[]);sd.textContent=JSON.stringify(data).replace(/</g,'\\u003c');[...d.querySelectorAll('img')].forEach((im,i)=>{const src=state.photos[i]||baseDoc.querySelectorAll('img')[i]?.getAttribute('src');if(src&&/^(?:https:\/\/practicum\.kg\/|data:image\/(?:png|jpeg|webp);base64,)/i.test(src))im.setAttribute('src',src)});
const enrollmentScript=d.querySelector('script[data-enrollment-script]')||d.createElement('script');
enrollmentScript.setAttribute('data-enrollment-script','');
enrollmentScript.defer=true;
enrollmentScript.src=new URL('../enrollment.js?v=2',location.href).href;
d.head.append(enrollmentScript);
let out='<!DOCTYPE html>\n'+d.documentElement.outerHTML;const old=JSON.parse(new DOMParser().parseFromString(template,'text/html').getElementById('site-data').textContent).settings,n=state.settings;if(n.phoneLabel.replace(/\D/g,'')!==n.phone.slice(1)||!/^\+996\d{9}$/.test(n.phone)||!/^996\d{9}$/.test(n.whatsapp)||!/^https:\/\/(www\.)?instagram\.com\//.test(n.instagram)||!/^https:\/\/(www\.)?threads\.(net|com)\//.test(n.threads)||Object.values(n).some(x=>/[<>"'\\]/.test(x)))throw Error('Проверьте номера и ссылки в контактах');out=replaceAllSafe(out,`https://wa.me/${old.whatsapp}`,`https://wa.me/${n.whatsapp}`);out=replaceAllSafe(out,`tel:${old.phone}`,`tel:${n.phone}`);out=replaceAllSafe(out,old.phoneLabel,n.phoneLabel);out=replaceAllSafe(out,old.addressKy,n.addressKy);out=replaceAllSafe(out,old.address,n.address);out=replaceAllSafe(out,old.instagram,n.instagram);out=replaceAllSafe(out,old.threads,n.threads);return PraktikumVideoUrl.upgradeSocialVideo(out)}
function preview(){
  const doc=new DOMParser().parseFromString(buildHtml(),'text/html');
  const groups=JSON.parse(doc.getElementById('site-data').textContent).groups;
  const grid=doc.getElementById('enrollment-grid');
  for(const g of groups){
    const card=doc.createElement('article');card.className='enrollment-card';
    card.textContent=[PraktikumGroups.programs[g.program].title.ru,g.start,g.scheduleRu,g.price+' сом'].join(' · ');
    grid.append(card);
  }
  doc.querySelectorAll('script,iframe,object,embed,meta[http-equiv]').forEach(e=>e.remove());
  $('previewFrame').srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
  $('previewDialog').showModal();
}
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buildHtml()],{type:'text/html;charset=utf-8'}));a.download='praktikum-site.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);snapshot('Собран HTML');toast('Готовый HTML скачан')}
async function publish(){let key=adminKey();if(!key)return;const b=$('publishBtn'),old=b.textContent;b.disabled=true;b.textContent='Публикую…';try{const html=buildHtml();if(!confirm('Опубликовать изменения на practicum.kg? Предыдущая версия будет сохранена.'))return;const r=await fetch(API+'/publish',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},redirect:'error',body:JSON.stringify({html,version:revision})});if(r.status===401){lock('Требуется повторный вход');throw new Error('Неверный пароль админки')}if(r.status===409)throw new Error('Сайт изменился. Обновите редактор и проверьте изменения.');if(!r.ok)throw Error(r.status===400?'Проверьте контакты, материалы и группы.':r.status===413?'Слишком большой объём данных. Сожмите фотографии.':'Не удалось опубликовать изменения.');revision=(await r.json()).updatedAt;$('previous').hidden=false;
try{
  const unpublishedGroups=state.groups.filter(group=>group.status!=='published');
  if(unpublishedGroups.length)localStorage.setItem(K,JSON.stringify({unpublishedGroups}));
  else localStorage.removeItem(K);
  snapshot('Опубликовано');
}catch{}
toast('Сайт опубликован');setTimeout(()=>window.open('../?v='+Date.now(),'_blank','noopener'),500)}catch(e){toast(e.message||'Ошибка публикации')}finally{b.disabled=false;b.textContent=old}}
function applySource(source,useDraft){original=source;original=PraktikumVideoUrl.upgradeSocialVideo(PraktikumContacts.upgradeHome(original));baseDoc=new DOMParser().parseFromString(original,'text/html');baseDoc.querySelector('.contact-photo-wrap')?.remove();baseData=JSON.parse(baseDoc.getElementById('site-data').textContent);const texts={};baseDoc.querySelectorAll('[data-content-key]').forEach(e=>texts[e.dataset.contentKey]=plainFrom(e));state={settings:{...baseData.settings},texts,photos:{},groups:structuredClone(baseData.groups||[]),videos:JSON.parse(JSON.stringify(baseData.videos||[])),resources:JSON.parse(JSON.stringify(baseData.resources||[])),questions:JSON.parse(JSON.stringify(baseData.questions||[]))};const draft=useDraft&&readDraft();const dr=draft&&(draft.unpublishedGroups||draft.savedRevision===revision||confirm('У вас есть черновик от другой версии сайта. Открыть его вместо текущей публикации?'))?draft:null;if(Array.isArray(dr?.unpublishedGroups))state.groups=[...dr.unpublishedGroups,...state.groups];else if(dr)state={...state,...dr,settings:{...state.settings,...(dr.settings||{})}};fillContacts();renderTexts();renderPhotos();renderGroupEditor();renderVideos();renderResources();renderQuestions();renderHistory();$('status').textContent=`Источник загружен · ${baseDoc.querySelectorAll('[data-content-key]').length} текстов · ${(baseData.resources||[]).length} материалов`;}

document.querySelectorAll('.nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav button').forEach(x=>x.classList.remove('active'));document.querySelectorAll('.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.tab).classList.add('active');$('pageTitle').textContent=titles[b.dataset.tab];if(b.dataset.tab==='stats')loadStats()});$('editEnrollment').onclick=()=>document.querySelector('.nav button[data-tab="groups"]').click();$('saveBtn').onclick=()=>{syncContacts();try{localStorage.setItem(K,JSON.stringify({...state,savedRevision:revision}));snapshot('Черновик сохранён');toast('Черновик сохранён')}catch(e){toast('Черновик слишком большой для браузера')}};$('previewBtn').onclick=()=>{try{preview()}catch(e){toast(e.message)}};$('publishBtn').onclick=publish;$('refreshStats').onclick=loadStats;$('statsDays').onchange=loadStats;$('textSearch').oninput=renderTexts;$('resetTexts').onclick=()=>{state.texts={};baseDoc.querySelectorAll('[data-content-key]').forEach(e=>state.texts[e.dataset.contentKey]=plainFrom(e));renderTexts();toast('Тексты сброшены')};$('clearDraft').onclick=()=>{localStorage.removeItem(K);localStorage.removeItem(H);location.reload()};

})();
