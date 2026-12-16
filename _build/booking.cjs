// Render meaningful information and direct contact links even before JS starts.
const templates={'/kurs/':'course','/kurs/online/':'online','/uslugi/':'services'};
const pricing='/kurs/ceny/';
function enhance({$,url,lang,loc,t,root,canonical}){
  const page=templates[url];
  if(!page&&url!==pricing&&url!=='/uslugi/ip-osoo/')return;
  $('head').append('<link data-generated rel="stylesheet" href="/booking.css?v=1">');
  if(page){
    const crumb={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[]};
    const parts=[['/','Практикум'],...(page==='online'?[['/kurs/',t('Курсы бухгалтерии|Бухгалтердик курстар')]]:[]),[url,t({course:'Курсы бухгалтерии в Бишкеке|Бишкектеги бухгалтердик курстар',online:'Онлайн-курс|Онлайн курс',services:'Бухгалтерские услуги|Бухгалтердик кызматтар'}[page])]];
    const path=parts.map(([path,label],i)=>{
      crumb.itemListElement.push({'@type':'ListItem',position:i+1,name:label,item:root+loc(path)});
      return path===url?'<span aria-current="page">'+label+'</span>':'<a href="'+loc(path)+'">'+label+'</a>';
    });
    $('.hero').prepend('<nav class="wrap booking-path" aria-label="'+t('Путь по сайту|Сайттагы жол')+'">'+path.join(' / ')+'</nav>');
    $('head').append('<script data-generated type="application/ld+json">'+JSON.stringify(crumb)+'</script>');
  }
  if(page==='course'||page==='online'){
    const format=page==='course'?t('очный курс|офлайн курс'):t('онлайн-курс|онлайн курс');
    const msg=t('Здравствуйте! Интересует |Саламатсызбы! ')+format+t(' «Бухгалтер на едином налоге 3 в 1». Подскажите дату старта, расписание и стоимость.| «Бирдиктүү салык боюнча бухгалтер 3 в 1». Башталышын, жадыбалын жана баасын айтып бересизби?');
    $('[data-whatsapp]').attr('href','https://wa.me/996220975266?text='+encodeURIComponent(msg));
    const dest=page==='course'?loc('/kurs/')+'#formats':loc(pricing);
    $('.hero-actions').append('<a class="text-link" href="'+dest+'">'+t('Цены и расписание|Баалар жана жадыбал')+'</a>');
  }
  if(page==='course'){
    const format=(online)=>{
      const mode=online?' data-format="online" data-program="singleTax"':'';
      const label=online?t('Онлайн в Zoom|Zoom аркылуу онлайн'):t('Очно в Бишкеке|Бишкекте офлайн');
      const detail=online?t('Один месяц. Прямые эфиры, записи уроков и обратная связь по заданиям. До записи уточните время трансляций.|Бир ай. Түз эфирлер, сабактардын жазуулары жана тапшырмалар боюнча пикир. Жазылардан мурун эфирдин убактысын тактаңыз.'):t('18 занятий за месяц на Токтогула, 208/1. Уточните, какая смена доступна в ближайшей группе.|Бир айда 18 сабак. Дарек — Токтогул көчөсү, 208/1. Жакынкы топто кайсы убакыт бош экенин тактаңыз.');
      const msg=t('Здравствуйте! Интересует курс «Бухгалтер на едином налоге 3 в 1».|Саламатсызбы! «Бирдиктүү салык боюнча бухгалтер 3 в 1» курсуна кызыгам.')+' '+label+'. '+t('Какие даты, расписание и стоимость за месяц?|Качан башталат, жадыбалы кандай жана бир айга канча төлөйм?');
      return '<article><h3>'+label+'</h3><p>'+detail+'</p>'+
      (online?'':'<p class="booking-times">9:00–12:00 · 13:00–16:00 · 17:00–20:00</p>')+
      '<p class="booking-price" data-enrollment'+mode+'><span class="'+lang+'">'+t('Цена и старт по запросу|Баасын жана башталышын тактаңыз')+'</span></p>'+
      '<a class="text-link" href="https://wa.me/996220975266?text='+encodeURIComponent(msg)+'">'+t('Уточнить в WhatsApp|WhatsApp аркылуу тактоо')+' ↗</a></article>';
    };
    $('#formats-title').after('<div class="booking-modes">'+format(false)+format(true)+'</div>');
    $('#formats .program-links').prepend('<a class="text-link" href="'+loc(pricing)+'#budget">'+t('Рассчитать расходы на обучение|Окууга кеткен чыгымды эсептөө')+' ↗</a>');
    $('#program .program-links').append('<a class="text-link" href="'+loc('/kurs/prepodavateli/')+'">'+t('Преподаватели и отзывы выпускников|Мугалимдер жана бүтүрүүчүлөрдүн пикирлери')+' ↗</a>');
  }
  if(page==='services'){
    const schema=$('script[type="application/ld+json"]').first(),service=JSON.parse(schema.text());
    service.description=$('meta[name=description]').attr('content');
    service.availableChannel={'@type':'ServiceChannel',serviceUrl:canonical+'#stoimost',servicePhone:{'@type':'ContactPoint',telephone:'+996550632221'}};
    schema.text(JSON.stringify(service));
    $('#questions').after(quote(t,loc));
    $('#questions .program-links').append('<a href="#stoimost" class="text-link">'+t('Составить запрос бухгалтеру|Бухгалтерге суроо даярдоо')+' ↓</a>');
  }
  if(url==='/uslugi/ip-osoo/'){
    $('.reading aside h2').after('<a class="text-link" href="'+loc('/uslugi/')+'#stoimost">'+t('Уточнить цену для ИП или ОсОО|ЖИ же ЖЧК үчүн баасын билүү')+' →</a>');
  }
  if(url===pricing){
    const article=$('.reading article');
    article.find('h2').eq(2).text(t('Как сравнить стоимость очного и онлайн-курса|Офлайн жана онлайн курстун баасын кантип салыштырууга болот'));
    article.find('.sources').after(budget(t));
  }
  if(url===pricing||page==='services')$('head').append('<script data-generated src="/booking.js?v=1" defer></script>');
}
function quote(t,loc){
  const field=(label,items)=>'<label><span>'+t(label)+'</span><select><option value="">'+t('Уточню позже|Кийин тактайм')+'</option>'+items.map(item=>'<option>'+t(item)+'</option>').join('')+'</select></label>';
  return '<section class="booking-quote wrap" aria-labelledby="quote-title">'+
  '<div><h2 id="quote-title">'+t('Сколько стоят услуги бухгалтера в Бишкеке?|Бишкекте бухгалтердик кызматтар канча турат?')+'</h2>'+
  '<p>'+t('Стоимость зависит от объёма работы. Выберите, что передать бухгалтеру, и запросите расчёт для своего бизнеса.|Баасы иштин көлөмүнө жараша болот. Бухгалтерге кайсы ишти тапшырарыңызды тандап, бизнесиңиз үчүн баасын сураңыз.')+'</p>'+
  '<h3>'+t('Разовая помощь|Бир жолку жардам')+'</h3><p>'+t('Например, выручка по кассе не совпала с выпиской. Укажите месяц и способ оплаты, попросите оценить сверку за этот период.|Мисалы, кассадагы түшүм банк көчүрмөсүнө дал келбейт. Айды жана төлөм ыкмасын көрсөтүп, салыштырып текшерүүнүн баасын сураңыз.')+'</p>'+
  '<h3>'+t('Ежемесячное сопровождение|Ай сайын тейлөө')+'</h3><p>'+t('Для магазина можно отдельно обсудить учёт поступлений в 1С, сверку продаж и отчётность. Спросите, какие задачи входят в ежемесячную плату.|Дүкөн үчүн товарды 1Ске киргизүү, сатууну текшерүү жана отчётторду өзүнчө талкуулаңыз. Айлык төлөмгө кайсы иштер кирерин сураңыз.')+'</p>'+
  '<a class="text-link" href="'+loc('/uslugi/ip-osoo/')+'">'+t('Что подготовить ИП и ОсОО|ЖИ жана ЖЧК эмнени даярдайт')+' ↗</a></div>'+
  '<div class="booking-box" id="stoimost" data-quote><h3>'+t('Запрос стоимости|Баасын суроо')+'</h3><div class="booking-fields" hidden>'+
  field('Форма бизнеса|Ишкердиктин түрү',['ИП|ЖИ','ОсОО|ЖЧК'])+
  field('Задача|Тапшырма',['Ежемесячный учёт|Ай сайын эсеп жүргүзүү','Подготовка отчётности|Отчёт даярдоо','Разовая сверка|Бир жолку текшерүү','Помощь с 1С|1С боюнча жардам'])+
  field('Документов в месяц|Айына документтердин саны',['1–20','21–50','51–100','Более 100|100дөн көп'])+
  field('Сотрудники|Кызматкерлер',['Без сотрудников|Кызматкер жок','1–5','6–15','Более 15|15тен көп'])+
  '</div><p class="booking-preview" aria-live="polite">'+t('Здравствуйте! Хочу узнать стоимость бухгалтерских услуг. Что входит в цену и что оплачивается отдельно?|Саламатсызбы! Бухгалтердик кызматтардын баасын билгим келет. Баага эмнелер кирет жана эмнеге өзүнчө төлөш керек?')+'</p>'+
  '<a class="button" href="https://wa.me/996550632221?text='+encodeURIComponent(t('Здравствуйте! Подскажите стоимость бухгалтерских услуг.|Саламатсызбы! Бухгалтердик кызматтардын баасын айтып бересизби?'))+'">'+t('Открыть в WhatsApp|WhatsApp аркылуу ачуу')+' ↗</a>'+
  '<small>'+t('Сообщение отправляете вы. Для первой оценки достаточно примерных данных.|Билдирүүнү өзүңүз жөнөтөсүз. Алгач болжолдуу маалымат жетиштүү.')+'</small></div></section>';
}
function budget(t){
  return '<section class="booking-box" id="budget"><h2>'+t('Бюджет на 18 очных занятий|18 офлайн сабакка чыгым')+'</h2>'+
  '<p>'+t('К цене курса прибавьте стоимость проезда туда и обратно за 18 занятий. Разделите итог на 18, чтобы узнать расходы на одно занятие.|Курстун баасына 18 сабакка барып-келүүнүн чыгымын кошуңуз. Бир сабактын чыгымын билүү үчүн жалпы сумманы 18ге бөлүңүз.')+'</p>'+
  '<div hidden data-budget><div class="booking-fields"><label>'+t('Весь курс, сом|Толук курс, сом')+'<input inputmode="decimal" maxlength="12" autocomplete="off"></label><label>'+t('Проезд за одно занятие, сом|Бир сабакка жол кире, сом')+'<input inputmode="decimal" maxlength="12" value="0" autocomplete="off"></label></div>'+
  '<output aria-live="polite"></output><small>'+t('Расчёт для вашего бюджета. Условия оплаты уточняйте у администратора.|Бул жеке чыгымыңызды эсептөө үчүн. Төлөө шарттарын администратордон тактаңыз.')+'</small></div></section>';
}
module.exports={templates,enhance};
