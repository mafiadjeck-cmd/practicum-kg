// Keep the same provider identifier in every translation and every course.
module.exports=({$,url,lang,loc,t,link,canonical,root,people,choice,team,practice,guides})=>{
  const org=root+'/#organization';
  const personID=id=>root+team+'#'+id;
  const provider={'@type':'EducationalOrganization','@id':org,name:'Практикум',url:root+'/'};
  const asJSON=obj=>JSON.stringify(obj).replace(/</g,'\\u003c');
  const schema=obj=>$('head').append(`<script data-generated type="application/ld+json">${asJSON({'@context':'https://schema.org',...obj})}</script>`);
  if(url==='/'){
    const item=$('script[type="application/ld+json"]').first(),data=JSON.parse(item.text());
    const center=data['@graph'].find(obj=>obj['@id']===org);
    center.hasMap='https://2gis.kg/bishkek/firm/70000001089574839';
    center.employee=people.map((id,i)=>{
      const card=$('#teachers .teacher').eq(i), name=card.find('h3').text().trim();
      card.find('img').attr('alt',name);
      return {'@type':'Person','@id':personID(id),name,url:root+loc(team)+'#'+id};
    });
    item.text(asJSON(data));
    const related=(selector,path,label)=>$(selector).first().append(`<p data-generated class="course-reference"><a href="${loc(path)}">${t(label)} ↗</a></p>`);
    related('#groups .container',choice,'Как выбрать между занятиями в классе и в Zoom|Класстагы сабак менен Zoom сабагынын кайсынысын тандаса болот?');
    related('#teachers .container',team,'Опыт преподавателей и отзывы учеников|Мугалимдердин тажрыйбасы жана окуучулардын пикирлери');
    related('#first-lesson .container',practice,'Задача для самостоятельной работы — один день в магазине|Өз алдынча иштөө үчүн тапшырма — дүкөндө бир күн');
  }
  if(url==='/kurs/'||url==='/kurs/online/'){
    const online=url==='/kurs/online/',node=$('script[type="application/ld+json"]').first();
    const course=JSON.parse(node.text());
    delete course.inLanguage; // The page language does not establish the language of instruction.
    course.provider=provider;
    course.name=t('Бухгалтер на едином налоге 3 в 1|Бирдиктүү салык боюнча бухгалтер 3 в 1')+(online?' — онлайн':' — офлайн');
    course.hasCourseInstance={'@type':'CourseInstance',courseMode:online?'online':'onsite',duration:'P1M',
      ...online?{}:{location:{'@type':'Place',name:'Практикум',address:{'@type':'PostalAddress',addressCountry:'KG',addressLocality:'Бишкек',streetAddress:t('ул. Токтогула, 208/1|Токтогул көчөсү, 208/1')}}}};
    node.text(asJSON(course));
  }
  if(!guides[url])return;
  const doc={'@type':url===team?'CollectionPage':'WebPage','@id':canonical+'#page',url:canonical,
    name:$('h1').text(),description:$('meta[name=description]').attr('content'),inLanguage:lang,
    publisher:provider,isPartOf:{'@id':root+'/#website'}};
  if(url===team)doc.mainEntity=people.map(id=>{
    const card=$('#'+id);
    return {'@type':'Person','@id':personID(id),url:canonical+'#'+id,name:card.find('h2').text(),
      description:card.find('div p').text(),jobTitle:t('Преподаватель|Мугалим'),worksFor:provider,
      image:new URL(card.find('img').attr('src'),root).href};
  });
  if(url===practice)doc.mainEntity={'@type':'LearningResource',name:doc.name,url:canonical,
    inLanguage:lang,learningResourceType:t('Практическое задание|Практикалык тапшырма'),
    teaches:t('Сверка остатков товара, денег и расчётов с поставщиком|Товардын, акчанын калдыгын жана жеткирүүчү менен эсептешүүлөрдү текшерүү'),
    isAccessibleForFree:true,provider};
  schema(doc);
};
