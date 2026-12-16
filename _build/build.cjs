const fs=require('node:fs'),path=require('node:path');
const cheerio=require('cheerio'),sharp=require('sharp');
const entries=require('./directions.cjs');
const {templates,enhance}=require('./booking.cjs');
const {tools,toolBody}=require('./tools.cjs');
const {choice,team,practice,people,guides,buildGuide}=require('./guides.cjs');
const root='https://practicum.kg';
process.chdir(path.join(__dirname,'..'));
function write(file,text){
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,text);
}
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
const file=url=>url.slice(1)+(url.endsWith('/')?'index.html':'');
const legacy={
 '/':['Практикум','Бишкекте бухгалтердик курстар жана кызматтар','Бишкекте жана онлайн бухгалтердик эсеп, 1С жана салыктар. ЖИ жана ЖЧК үчүн бухгалтердик кызматтар. Токтогул көчөсү, 208/1.'],
 '/kurs/':['Курс с нуля','Бишкекте нөлдөн баштап бухгалтердик курстар','Бишкекте бир айда 18 сабак. Баштапкы документтер, 1С 8.3, салык жана отчёттуулук боюнча программа, тапшырмалар жана топко жазылуу.'],
 '/kurs/online/':['Онлайн-курс','Кыргызстанда бухгалтердик эсепти онлайн окуу','Бирдиктүү салык боюнча бухгалтер курсу. Zoom аркылуу бир ай окуу, тапшырмалар, сабактардын жазуулары жана мугалимдин пикири.'],
 '/kurs/1c/':['Задача о поставке в 1С','1С 8.3 тапшырмасы — товар жана карыз','Товар келгенден кийин кампадагы калдыкты жана жеткирүүчүгө карызды эсептеп, жообуңузду текшериңиз.'],
 '/uslugi/':['Бухгалтерские услуги','Бишкекте бухгалтердик кызматтар','ЖИ жана ЖЧК үчүн бухгалтердик аутсорсинг. Баштапкы документтерди, отчёттуулукту жана 1С менен иштөөнү талкуулаңыз.'],
 '/materials.html':['ЭСФ и импорт','Кыргызстанда ЭЭФ 2.0 жана импорттун эсеби','Электрондук эсеп-фактурадагы айырманы талдоо, импорттук документтерди салыштыруу жана реестрдин үлгүсүн жүктөө.']
};
const hub='/instrumenty/';
const catalogue=Object.fromEntries(Object.entries(legacy).map(([key,[ru,ky]])=>[key,ru+'|'+ky]));
for(const [url,h] of entries) catalogue[url]=h;
catalogue[hub]='Инструменты бухгалтера|Бухгалтердин куралдары';
for(const [key,[name]] of Object.entries(tools)) catalogue[hub+key+'/']=name;
for(const [url,[label]] of Object.entries(guides))catalogue[url]=label;
const pages=Object.keys(catalogue);
const groups=[choice,team,practice,'/kurs/','/kurs/online/','/kurs/ceny/','/kurs/1c-bishkek/','/kurs/nalogi/','/kurs/esf-ettn/'];
const service=['/uslugi/','/uslugi/ip-osoo/'];
const related={
 '/kurs/':[choice,team,practice,'/kurs/ceny/','/kurs/1c-bishkek/','/kurs/nalogi/','/kurs/esf-ettn/',hub+'test/'],
 '/kurs/online/':[choice,team,'/kurs/ceny/','/kurs/nalogi/',hub+'edinyy-nalog/','/kurs/esf-ettn/'],
 '/kurs/1c/':[practice,hub+'zadachi-1c/','/kurs/1c-bishkek/'],
 '/uslugi/':['/uslugi/ip-osoo/',hub+'dokumenty/',hub+'kalendar/',hub+'zarplata/',hub+'nds/'],
 '/materials.html':['/kurs/esf-ettn/',hub+'dokumenty/',hub+'zadachi-1c/']
};
const extras={
 '/kurs/':[
 'Как стать бухгалтером с нуля и чему учиться сначала?|Бухгалтер болуу үчүн эмнеден баштасам болот?',
 'Научитесь читать накладную, затем составлять проводки и проверять их в 1С. Например, если магазин получил товар на 5 000 сом и заплатил 3 000, в отчёте по расчётам с поставщиком должен остаться долг 2 000 сом. Сравните его с накладной и выпиской.|Адегенде коштомо кагазды окуп, эсептик жазууларды түзүп, аларды 1Стен текшерүүнү үйрөнүңүз. Дүкөн 5 000 сомдук товар алып, 3 000 сом төлөсө, жеткирүүчүнүн отчётунда 2 000 сом карыз калышы керек. Карызды коштомо кагаз жана банк көчүрмөсү менен салыштырыңыз.',
 'Как подготовиться к первому занятию?|Биринчи сабакка кантип даярданам?',
 'Попробуйте провести покупку в открытом уроке. Запишите, в какой момент возникает долг. Этот пример можно разобрать с преподавателем.|Ачык сабакта сатып алууну каттап көрүңүз. Карыз качан пайда болорун жазып, мугалим менен талкуулаңыз.',
 'Что разбирают на первых пяти занятиях?|Алгачкы беш сабакта эмнелер өтүлөт?',
 'Вы разберёте первичные документы, бухгалтерские проводки и движение денег. Например, сравните дату получения товара в накладной с датой оплаты по банковской выписке.|Баштапкы документтерди, бухгалтердик жазууларды жана акчанын кыймылын талдайсыз. Мисалы, коштомо кагаздагы товарды алган күн менен банк көчүрмөсүндөгү төлөм күнүн салыштырасыз.'],
 '/kurs/online/':[
 'Как выстроить практику дома?|Үйдө кантип машыгам?',
 'Начните с таблицы дневной выручки. После урока повторите операцию самостоятельно, сравните результат и отправьте преподавателю вопрос с расчётом.|Күндүк түшүм таблицасынан баштаңыз. Сабактан кийин операцияны өз алдынча кайталап, натыйжаны салыштырып, эсеп менен суроону мугалимге жөнөтүңүз.',
 'Можно ли вернуться к сложной теме?|Татаал теманы кайталоого болобу?',
 'Занятия идут в Zoom, доступны записи. До оплаты уточните срок доступа и как получить обратную связь по заданию.|Сабак Zoom аркылуу өтөт, жазуулары бар. Төлөөрдөн мурун жазууларга кирүү мөөнөтүн жана жооп алуу жолун тактаңыз.'],
 '/uslugi/':[
 'Чем приходящий бухгалтер отличается от бухгалтерского аутсорсинга?|Келип иштеген бухгалтер менен бухгалтердик аутсорсингдин айырмасы эмнеде?',
 'Приходящий бухгалтер работает у вас по согласованному графику. При аутсорсинге вы передаёте исполнителю конкретные задачи, например ведение учёта в 1С или подготовку отчётности. Если нужен выезд в Бишкеке, уточните его возможность и стоимость отдельно.|Келип иштеген бухгалтер макулдашылган убакта кеңсеңизде иштейт. Аутсорсингде аткаруучуга 1Сте эсеп жүргүзүү же отчёт даярдоо сыяктуу иштерди тапшырасыз. Бишкекте кеңсеңизге келип иштөө мүмкүнчүлүгүн жана баасын өзүнчө тактаңыз.',
 'От чего зависят цены на бухгалтерские услуги?|Бухгалтердик кызматтардын баасы эмнеге жараша болот?',
 'Для расчёта стоимости укажите число сотрудников и примерное количество накладных и банковских операций за месяц. Отдельно отметьте, нужно ли восстановить учёт за прошлые периоды. Так вы сможете сравнить стоимость разовой работы и ежемесячного сопровождения.|Бааны эсептөө үчүн кызматкерлердин санын, бир айдагы коштомо кагаздардын жана банк операцияларынын болжолдуу санын айтыңыз. Өткөн мезгилдин эсебин калыбына келтирүү керек болсо, өзүнчө белгилеңиз. Ошондо бир жолку иш менен ай сайын тейлөөнүн баасын салыштыра аласыз.',
 'Как подготовиться к сверке?|Салыштырууга кантип даярдануу керек?',
 'Выберите период, выгрузите выписку и составьте список продаж. Например, при расхождении по QR отметьте дату продажи и день зачисления в банке.|Мезгилди тандап, банк көчүрмөсүн жана сатууларды даярдаңыз. QR боюнча айырма болсо сатуу жана эсепке түшүү күндөрүн белгилеңиз.']
};
// Hash the final serialized script text, after translation and whitespace normalization.
function protectPage(html){
  // A single shared Google queue. Hash the bootstrap together with the other inline scripts.
  const googleTag = '<script data-generated async src="https://www.googletagmanager.com/gtm.js?id=GTM-MC34G2B9"></script>'+
    "<script data-generated>window.dataLayer=window.dataLayer||[];function gtag(){window.dataLayer.push(arguments);}gtag('set',{allow_google_signals:false,allow_ad_personalization_signals:false});gtag('js',new Date());</script>";
  html=html.replace(/<head>(<meta charset=[^>]*>)?/i,match=>match+googleTag);
  const hashes=[];
  for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(!body.trim()||/\bsrc=|application\/(?:ld\+)?json/.test(attrs))continue;
    const hash=require('node:crypto').createHash('sha256').update(body.replace(/\r\n?/g,'\n')).digest('base64');
    hashes.push("'sha256-"+hash+"'");
  }
  const rules=[
    "default-src 'self'", "base-uri 'none'", "object-src 'none'", "form-action 'self'",
    "script-src 'self' https://www.googletagmanager.com https://www.googleadservices.com/pagead/ https://www.google.com/pagead/ "+hashes.join(' '),
    "style-src 'self' 'unsafe-inline'", "font-src 'self'",
    "frame-src https://www.googletagmanager.com https://widgets.2gis.com https://www.instagram.com https://www.youtube-nocookie.com https://www.youtube.com",
    "connect-src 'self' https://praktikum-cms-api.onrender.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://www.google.kg https://ad.doubleclick.net",
    "img-src 'self' data: https://practicum.kg https://*.google-analytics.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://www.google.kg",
    "media-src 'self' https: blob:"
  ];
  const security='<meta data-generated http-equiv="Content-Security-Policy" content="'+rules.join('; ')+'"><meta data-generated name="referrer" content="strict-origin-when-cross-origin">';
  return html.replace(/<head>(<meta charset=[^>]*>)?/i,match=>match+security);
}

function generate(ky){
  const source=cheerio.load(read('base.html'));
  const lang=ky?'ky':'ru',loc=url=>(ky?'/ky':'')+url;
  const t=pair=>pair.split('|')[ky?1:0]||pair.split('|')[0];
  const link=url=>`<a href="${loc(url)}">${t(catalogue[url])}</a>`;
  const links=list=>`<div class="topic-list">${[...new Set(list)].map(link).join('')}</div>`;
  function faq(items){
    if(items.length%2)throw new Error('Missing answer for '+items.at(-1));
    let block='<h2>'+t('Частые вопросы|Көп берилген суроолор')+'</h2>';
    for(let i=0;i<items.length;i+=2){
      block+='<details><summary>'+t(items[i])+'</summary><p>'+t(items[i+1])+'</p></details>';
    }
    return block;
  }
  const panel=online=>`<h2>${online?t('Онлайн в Zoom|Zoom аркылуу онлайн'):t('Очно в Бишкеке|Бишкекте офлайн')}</h2>
    <div data-enrollment ${online?'data-format="online" data-program="singleTax"':''}><span class="${lang}">${t('Уточнить цену и дату старта можно у администратора.|Бааны жана башталуу күнүн администратордон тактаңыз.')}</span></div>
    <a href="https://wa.me/996220975266?text=${encodeURIComponent(t('Подскажите дату старта и цену курса|Курстун баасын жана башталышын тактап бериңизчи')+' '+(online?'онлайн':'офлайн'))}">${t('Спросить в WhatsApp|WhatsApp аркылуу суроо')} ↗</a>`;
  function shell(url,title,desc,body,kind){
    const svc=service.includes(url),phone=svc?'550 632 221':'220 975 266';
    const phoneN=phone.replaceAll(' ','');
    const isHub=url===hub;
    const parent=svc?'/uslugi/':groups.includes(url)?'/kurs/':hub;
    const itemlist=Object.entries(tools).map(([k,[label,summary]])=>`<a href="${loc(hub+k+'/')}">${t(label)} ↗<small>${t(summary)}</small></a>`).join('');
    const nav=guides[url]?['/kurs/','/kurs/ceny/',choice,team,practice]:svc?['/uslugi/',hub+'dokumenty/',hub+'kalendar/']:kind?[hub,'/kurs/',kind==='zadachi-1c'?'/kurs/1c/':'/kurs/online/']:['/kurs/','/kurs/ceny/',hub];
    const schema={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:['/',...isHub?[]:[parent],url].map((path,i)=>({'@type':'ListItem',position:i+1,name:t(catalogue[path]),item:root+loc(path)}))};
    return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} | Практикум</title><meta name="description" content="${desc}"><link rel="icon" href="/favicon.ico"><link rel="stylesheet" href="/kurs/style.css?v=3">
    <script type="application/ld+json">${JSON.stringify(schema)}</script>
    <script defer src="/analytics.js"></script>${kind?'<script defer src="/calculations.js?v=1"></script>':''}
    ${(url==='/kurs/ceny/'||url===choice)?'<script defer src="/admin/groups.js"></script><script defer src="/enrollment.js?v=5"></script>':''}</head>
    <body class="guide"><header class="topbar"><div class="wrap header-content"><a class="brand" href="/"><img src="/kurs/logo.jpg" alt="" width="38" height="38">Практикум</a><div class="header-actions"><a class="nav-phone" href="tel:+996${phoneN}">+996 ${phone}</a><div class="language"><button data-lang="ru">RU</button><button data-lang="ky">KG</button></div></div></div></header>
    <main class="wrap"><nav class="path">${link('/')}${isHub?'':' / '+link(parent)}</nav>
    <h1>${title}</h1><p class="intro">${desc}</p>
    ${isHub?`<div class="directory-items">${itemlist}</div><h2>${t('Обучение и услуги|Окуу жана кызматтар')}</h2>${links([...groups,...service,'/materials.html'])}`:
    `<div class="reading"><article>${body}</article><aside><h2>${svc?t('Обсудить учёт|Эсепти талкуулоо'):t('Обучение в «Практикуме»|«Практикумда» окуу')}</h2>
    <p>${svc?t('Напишите, что требуется проверить и за какой период.|Эмнени жана кайсы мезгилге текшерүү керектигин жазыңыз.'):t('Занятия в Бишкеке на Токтогула, 208/1 и онлайн по Кыргызстану.|Бишкекте Токтогул көчөсү, 208/1 дарегинде жана Кыргызстан боюнча онлайн.')}</p>
    <a class="button" href="https://wa.me/996${phoneN}?text=${encodeURIComponent(t('Здравствуйте! Интересует тема «|Саламатсызбы! Суроом бар. «')+title+'»')}">${t('Написать в WhatsApp|WhatsAppка жазуу')}</a>${links(nav.filter(item=>item!==url))}</aside></div>`}
    </main><footer><div class="wrap topic-list">${link('/')}${link(hub)}<a href="tel:+996${phoneN}">+996 ${phone}</a><a href="/privacy.html">${t('Конфиденциальность|Купуялык')}</a></div></footer></body></html>`;
  }
  for(const url of pages){
    const entry=entries.find(row=>row[0]===url);
    const kind=url.slice(hub.length,-1);
    let html;
    if(templates[url]) html=read('_build/templates/'+templates[url]+'.html');
    else if(legacy[url]) html=read(url==='/'?'base.html':file(url));
    else if(guides[url]){
      const [title,description]=guides[url];
      html=shell(url,t(title),t(description),buildGuide({url,t,loc,link,links,faq,panel,source,lang}));
    } else if(entry){
      const [,title,intro,...parts]=entry;
      const body=(url==='/kurs/ceny/'?panel(false)+panel(true)+'<p class="sources"><a href="https://2gis.kg/bishkek/firm/70000001089574839/tab/prices">'+t('Прайс центра в 2ГИС|2ГИСтеги баалар')+'</a> · '+t('В карточке может быть указана цена без уточнения формата. Перед оплатой подтвердите стоимость выбранной группы у администратора.|Карточкада окуу форматы көрсөтүлбөшү мүмкүн. Төлөөрдөн мурун өзүңүз тандаган топтун баасын администратордон тактаңыз.')+'</p>':'')+
        `<h2>${service.includes(url)?t('Порядок работы|Иштөө тартиби'):t('Что разберём|Эмнени үйрөнөбүз')}</h2>
        <ol>${parts.slice(0,3).map(item=>'<li>'+t(item)+'</li>').join('')}</ol>
        <h2>${t('Пример из практики|Практикалык мисал')}</h2><p class="example">${t(parts[3])}</p>${links([...parts.slice(-2),...url==='/kurs/ceny/'?[choice,team]:url==='/kurs/1c-bishkek/'?[practice]:[]])}${faq(parts.slice(4,-2))}`;
      html=shell(url,t(title),t(intro),body);
    } else if(url===hub) html=shell(url,t(catalogue[hub])+' · Кыргызстан',t('Бесплатные калькуляторы, календарь, задачи по 1С и образцы для работы с документами. Без регистрации.|Акысыз эсептегичтер, календарь, 1С тапшырмалары жана документ үлгүлөрү. Катталуунун кереги жок.'),'');
    else html=shell(url,t(tools[kind][0]),t(tools[kind][1]),toolBody(kind,t)+links(kind==='test'?[hub+'zadachi-1c/','/kurs/1c/']:kind==='zadachi-1c'?['/kurs/1c/','/kurs/1c-bishkek/']:kind==='dokumenty'?['/materials.html','/kurs/esf-ettn/']:['/kurs/nalogi/',hub+'dokumenty/']),kind);
    const $=cheerio.load(html);
    $('[data-generated]').remove();
    if(url==='/'){
      $('link[href^="https://fonts.googleapis.com"],link[href^="https://fonts.gstatic.com"]').remove();
      $('head').prepend('<link rel="preload" href="/fonts/golos-text-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin><style>'+read('fonts/home.css')+'</style>');
      $('meta[charset]').prependTo('head');
    }
    const canonical=root+loc(url);
    $('html').attr('lang',lang);
    if(url==='/') { $('html').attr('lang-mode',lang); $('meta[name=robots]').remove() }
    if(legacy[url]&&ky){
      const [,title,description]=legacy[url];
      $('title').text(title+' | Практикум');
      $('meta[name=description]').attr('content',description);
      $('script[type="application/ld+json"]').each((_,el)=>{
        const obj=JSON.parse($(el).text());
        if(obj['@type']==='Course'||obj['@type']==='Service'){
          obj.name=title;obj.description=description;obj.url=canonical;obj['@id']=canonical+'#'+obj['@type'].toLowerCase();
          if(obj.serviceType) obj.serviceType=title;
        }
        $(el).text(JSON.stringify(obj));
      });
    }
    $('link[rel=canonical], link[hreflang], meta[property="og:url"],meta[property="og:title"],meta[property="og:description"]').remove();
    $('head').append(`<link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="ru" href="${root+url}"><link rel="alternate" hreflang="ky" href="${root+'/ky'+url}"><link rel="alternate" hreflang="x-default" href="${root+url}">
      <meta property="og:url" content="${canonical}"><meta property="og:title" content="${$('title').text()}"><meta property="og:description" content="${$('meta[name=description]').attr('content')}">
      <link data-generated rel="stylesheet" href="/study.css?v=2"><script data-generated defer src="/locale.js?v=1"></script>`);
    $('.language').removeAttr('hidden');
    if(url==='/uslugi/') $('script:not([src],[type])').remove();
    $('[data-lang],[data-language],[data-locale]').each((_,el)=>{
      const language=$(el).attr('data-lang')||$(el).attr('data-language')||$(el).attr('data-locale');
      if(!['ru','ky'].includes(language))return;
      const active=language===lang;
      $(el).replaceWith(`<a class="${url==='/'?'lang-btn '+(active?'is-active':''):''}" data-locale="${language}" hreflang="${language}" lang="${language}" href="${(language==='ky'?'/ky':'')+url}" ${active?'aria-current="page"':''}>${language==='ky'?'KG':'RU'}</a>`);
    });
    require('./course-meta.cjs')({$,url,lang,loc,t,link,canonical,root,people,choice,team,practice,guides});
    enhance({$,url,lang,loc,t,root,canonical});
    if(url==='/materials.html'){
      $('script:not([src],[type])').each((_,el)=>$(el).text($(el).text().replace(/const lang =[\s\S]*?if \(location.hash === '#esf'/,"const lang = document.documentElement.lang;\n    if (location.hash === '#esf'")));
    }
    if(related[url]){
      const questions=extras[url]?faq(extras[url]):'';
      const extra=`<section data-generated class="wrap study-more">${questions}<h2>${t('Полезные материалы|Пайдалуу материалдар')}</h2>${links([...related[url],hub])}</section>`;
      if($('.apply').length) $('.apply').before(extra); else $('main').append(extra);
    }
    if(url==='/'){
      for(const [i,list] of [[0,['/kurs/ceny/','/kurs/1c-bishkek/','/kurs/nalogi/','/kurs/esf-ettn/']],[1,['/uslugi/ip-osoo/']],[2,[hub,hub+'kalendar/',hub+'zadachi-1c/']]]){
        for(const path of list) $('.directory-group .directory-links').eq(i).append(`<li><a class="directory-link" href="${loc(path)}">${t(catalogue[path])}</a></li>`);
      }
      $('#accounting-services .service-intake').after('<p class="service-price"><a style="color:inherit;text-underline-offset:4px" href="'+loc('/uslugi/')+'#stoimost">'+t('Стоимость бухгалтерских услуг для ИП и ОсОО|ЖИ жана ЖЧК үчүн бухгалтердик кызматтардын баасы')+' ↗</a></p>');
      $('img').each((_,el)=>$(el).attr('data-original',$(el).attr('src')));
      if(ky) $('.contact-map iframe').attr('title','Практикум 2ГИС картасында, Бишкек, Токтогул көчөсү, 208/1');
      $('#videos iframe').each((_,el)=>$(el).attr('data-embed',$(el).attr('src')).removeAttr('src'));
      $('script[src*="home-navigation"]').attr('src','/home-navigation.js?v=2');
      $('script:not([src],[type])').each((_,el)=>{
        let code=$(el).text();
        if(!code.includes('function renderGroups'))return;
        code=code.replace("document.querySelectorAll('.video-play').forEach(link=>{\n    link.addEventListener('click',event=>{",
          "document.addEventListener('click',event=>{\n      const link=event.target.closest('.video-play');if(!link)return;")
          .replace(/player.focus\(\);\s*}\);\s*}\);/,'player.focus();\n  });')
          .replace("path+(language()==='ky'?'?lang=ky':'')+'#'","path+'#'")
          .replace('  updateLanguage();',`  updateLanguage();
  document.addEventListener('content-ready',({detail:next})=>{
    const changed=k=>JSON.stringify(next[k])!==JSON.stringify(data[k]);
    const reset=changed('questions')&&next.questions?.length;
    const update=changed('resources');
    const groupsChanged=changed('groups')||changed('settings');
    if(!next.questions?.length) next.questions=data.questions;
    Object.assign(data,next);
    if(reset){Object.assign(state,{answers:[],question:0,done:false});renderTrainer()}
    if(update){renderFilters();renderResources()}
    if(groupsChanged){
      renderGroups();
      for(const link of document.querySelectorAll('a[href^="https://wa.me/"]:not([data-contact-purpose="services"])')){
        if(link.href.startsWith('https://wa.me/996550632221'))continue;
        const url=new URL(link.href);
        if(/^996\\d{9}$/.test(data.settings.whatsapp)){url.pathname='/'+data.settings.whatsapp;link.href=url.href}
      }
    }
  });`);
        if(!code.includes('content-ready')||code.includes("querySelectorAll('.video-play')"))throw Error('homepage script mismatch');
        $(el).text(code);
      });
      for(const path of ['site-contacts.js','admin/video-url.js','admin/videos.js','home-sync.js']) $('body').append(`<script defer src="/${path}?v=7"></script>`);
    }
    $('[href],[src]').each((_,el)=>{
      const node=$(el),key=node.attr('src')?'src':'href',value=node.attr(key);
      if(!value||value.startsWith('#')||node.is('link[hreflang],link[rel=canonical],[data-locale]'))return;
      const item=new URL(value,root+url);
      if(item.origin!==root)return;
      if(ky&&pages.includes(item.pathname))item.pathname='/ky'+item.pathname;
      if(item.pathname==='/analytics.js')item.search='?v=3';
      if(item.pathname==='/enrollment.js'||item.pathname==='/kurs/page.js')item.search='?v=7';
      node.attr(key,item.pathname+item.search+item.hash);
    });
    $('img').each((_,img)=>{
      const el=$(img),src=el.attr('src');
      if(!src?.endsWith('.jpg'))return;
      const photo=photos.get(src);
      if(!photo)return;
      if(photo.webp)el.attr('src',photo.webp);
      if(!el.attr('width'))el.attr({width:photo.width,height:photo.height});
      if(el.parents('.hero').length)el.attr('fetchpriority','high');
      else if(!el.closest('header').length) el.attr({decoding:'async',loading:'lazy'});
    });
    if(templates[url]) $(ky?'.ru':'.ky').remove();
    else if(ky) $('.ru').not('[data-enrollment] .ru').remove();
    else if(url==='/') $('.ky').not('[data-enrollment] .ky').remove();
    write(file(loc(url)),protectPage($.html().replace(/[ \t]+$/gm,'').replace(/\n[ \t]*\n(?:[ \t]*\n)*/g,'\n')));
  }
}
const photos=new Map();
async function build(){
  for(const folder of ['kurs','media']){
    for(const file of fs.readdirSync(folder).filter(f=>f.endsWith('.jpg'))){
      const src=folder+'/'+file,raw=fs.readFileSync(src),sharpImage=sharp(raw);
      const {width,height}=await sharpImage.metadata();
      const output=await sharpImage.rotate().webp({quality:82}).toBuffer();
      const webp=output.length<raw.length*.94?'/'+src.replace('.jpg','.webp'):null;
      if(webp)write(webp.slice(1),output);
      photos.set('/'+src,{width,height,webp});
    }
  }
  generate(true);
  generate(false);
  const urls=pages.flatMap(p=>[p,'/ky'+p]);
  // Only record dates of substantive changes to published page content.
  const updated=new Set(['/',...Object.keys(templates),'/kurs/ceny/','/uslugi/ip-osoo/']);
  const modified=p=>updated.has(p.replace(/^\/ky\//,'/'))?'<lastmod>2026-12-16</lastmod>':'';
  write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(p=>'  <url><loc>'+root+p+'</loc>'+modified(p)+'</url>').join('\n')+'\n</urlset>\n');
  for(const [name,ru,ky,line] of [
    ['payments','Дата;Касса;QR;Отчёт;Разница','Күнү;Касса;QR;Отчёт;Айырма','01.12.2026;7500;4500;12000;0'],
    ['stock','Товар;Единица;Начало;Приход;Расход;Остаток','Товар;Бирдик;Башында;Кириш;Чыгыш;Калдык','A-01;шт.;8;12;5;15'],
    ['docs','Дата;Документ;Номер;Контрагент;Сумма;Статус','Күнү;Документ;Номер;Контрагент;Сумма;Абал','01.12.2026;ЭСФ;001;ABC;2400;OK']
  ])for(const [lang,head] of [['ru',ru],['ky',ky]])write('samples/'+name+'-'+lang+'.csv','\uFEFF'+head+'\r\n'+line+'\r\n');
  const times=['09:00','10:00','12:00','16:00'];
  for(const [lang,header,docs] of [
    ['ru','Время;Документ;Остаток тетрадей (шт.);Касса (сом);Банк (сом);Долг поставщику (сом)',['На начало дня','Накладная № 14','Платёж № 7','Продажа № 3']],
    ['ky','Убакыт;Документ;Дептер калдыгы (даана);Касса (сом);Банк (сом);Жеткирүүчүгө карыз (сом)',['Күндүн башында','№ 14 коштомо кагаз','№ 7 төлөм','№ 3 сатуу']]
  ])write('samples/shop-'+lang+'.csv','\uFEFF'+[header,...times.map((time,i)=>time+';'+docs[i]+';'+(i===0?'0;0;8000;0':';;;'))].join('\r\n')+'\r\n');
  console.log(urls.length,'pages',photos);
}
build().catch(e=>{console.error(e);process.exitCode=1});
