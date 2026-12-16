const fs=require('fs'), load=require('cheerio').load, assert=require('node:assert/strict'),vm=require('node:vm');
const {parseAmount,calculate,deadlines}=require('../calculations.js');
const path=require('node:path');
process.chdir(path.join(__dirname,'..'));
function text(file){return fs.readFileSync(file,'utf8')}
const site='https://practicum.kg';
const urls=[...text('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
function file(url){return url.slice(1)+(url.endsWith('/')?'index.html':'')}
const pages=new Map(urls.map(u=>[u,load(text(file(u)))]));
const titles=new Set(),errors=[],graph=new Map();
function check(value,msg){if(!value)errors.push(msg)}
for(const [url,$] of pages){
  const lang=url.startsWith('/ky/')?'ky':'ru',base=lang==='ky'?url.slice(3):url;
  graph.set(url,new Set());
  const questions=$('details summary').toArray().map(el=>$(el).text().trim()).filter(label=>label.endsWith('?'));
  check(questions.length===new Set(questions).size,url+' duplicate question');
  $('details').each((i,el)=>check($(el).clone().find('summary').remove().end().text().trim().length>0,url+' empty answer '+i));

const policies=$('meta[http-equiv="Content-Security-Policy"]');
  const policy=policies.attr('content')||'';
  check(policies.length===1&&policy.includes("object-src 'none'")&&policy.includes("base-uri 'none'"),url+' CSP');
  const scriptPolicy=policy.split(';').find(item=>item.trim().startsWith('script-src '))||'';
  check(scriptPolicy.includes("'self'")&&!/unsafe-inline|unsafe-eval/.test(scriptPolicy),url+' scripts');
  $('script:not([src])').each((i,el)=>{
    if($(el).attr('type')?.includes('json')||!$(el).text().trim())return;
    const hash=require('node:crypto').createHash('sha256').update($(el).text()).digest('base64');
    check(scriptPolicy.includes("'sha256-"+hash+"'"),url+' script hash '+i);
  });
  const gtm=$('head script[src^="https://www.googletagmanager.com/gtm.js"]');
  check(gtm.length===1&&gtm.attr('src')==='https://www.googletagmanager.com/gtm.js?id=GTM-MC34G2B9'&&gtm.is('[async]'),url+' GTM');
  check(gtm.next('script').text().includes("gtag('js',new Date())"),url+' Google tag bootstrap');
  check(scriptPolicy.includes('https://www.googletagmanager.com')&&policy.includes('https://googleads.g.doubleclick.net'),url+' Ads CSP');
  if(base==='/'){
    const frame=$('#contact iframe');
    check(frame.length===1&&frame.attr('src').startsWith('https://widgets.2gis.com/widget?')&&frame.attr('src').includes('70000001089574839')&&frame.attr('loading')==='lazy',url+' 2GIS');
    check(!$('.contact-photo-wrap').length&&$('.map-link').attr('href').includes('74.584031,42.872848'),url+' directions');
  }

  if (['/kurs/','/kurs/online/','/uslugi/','/kurs/ceny/'].includes(base)){
    check(!$(lang==='ru'?'.ky':'.ru').length,url+' mixed translations');
    const phone=base==='/uslugi/'?'996550632221':'996220975266';
    check($('a[href^="https://wa.me/"]').length>0,url+' missing WhatsApp');
    $('a[href^="https://wa.me/"],a[href^="tel:"]').each((_,el)=>check(new URL($(el).attr('href')).pathname.slice(1)===phone,url+' phone mismatch'));
    if(base==='/kurs/')check($('#formats [data-enrollment]').length===2,url+' compare formats');
    if(base==='/uslugi/')check($('#stoimost select').length===4,url+' estimate');
    if(base==='/kurs/ceny/')check($('#budget input').length===2,url+' costs');
  }
  for(const selector of ['title','h1','link[rel="canonical"]','meta[name=description]','script[src="/analytics.js?v=3"]']) check($(selector).length===1,url+' '+selector);
  check($('html').attr('lang')===lang,url+' lang');
  check(!titles.has($('title').text()),url+' duplicate title');titles.add($('title').text());
  check(!$('meta[name="robots"]').length,url+' robots');
  check($('link[rel="canonical"]').attr('href')===site+url,url+' canonical');
  for(const code of ['ru','ky']) {
    const expected=(code==='ky'?'/ky':'')+base;
    check($('link[hreflang='+code+']').attr('href')===site+expected&&pages.has(expected),url+' '+code);
    check($('a[data-locale='+code+']').attr('href')===expected,url+' toggle '+code);
  }
  $('script:not([src])').each((i,el)=>{
    try{if($(el).attr('type')?.includes('json'))JSON.parse($(el).text());else new vm.Script($(el).text())}
    catch(e){errors.push(url+' '+i+' '+e.message)}
  });
  $('a[href], [src],link[rel=stylesheet]').each((i,el)=>{
    const a=$(el),to=new URL(a.attr('href')||a.attr('src'),site+url);
    if(to.origin!==site)return;
    if(pages.has(to.pathname)&&el.tagName==='a')graph.get(url).add(to.pathname);
    check(fs.existsSync(file(to.pathname)),url+' missing '+to.pathname);
    if(to.hash&&pages.has(to.pathname)) check(pages.get(to.pathname)('[id="'+to.hash.slice(1)+'"]').length,url+' fragment '+to.pathname+to.hash);
    if(to.pathname.endsWith('.js'))new vm.Script(text(file(to.pathname)));
  });
}
const {choice,team,practice,people}=require('./guides.cjs');
for(const prefix of ['','/ky']){
  for(const slug of [choice,team,practice]){
    const url=prefix+slug, $=pages.get(url);
    check(graph.get(prefix+'/').has(url),'missing homepage link '+url);
    if(!$)continue;
    const data=$('script[type="application/ld+json"]').toArray().map(el=>JSON.parse($(el).text())).find(x=>x['@id']===site+url+'#page');
    check(data?.publisher?.['@id']===site+'/#organization','guide schema mismatch '+url);
    if(slug===team)check(people.every(id=>data?.mainEntity.some(p=>p.name&&p.name===$('#'+id+' h2').text()&&p.url===site+url+'#'+id&&fs.existsSync(file(new URL(p.image).pathname)))),url+' instructor details');
    if(slug===practice){
      const csv='/samples/shop-'+(prefix?'ky':'ru')+'.csv';
      check($('a[href="'+csv+'"]').length===1&&text(file(csv)).trim().split(/\r?\n/).every(row=>row.split(';').length===6),url+' exercise file');
      check(data?.mainEntity?.isAccessibleForFree===true,url+' free exercise');
    }
    if(slug===choice)check($('[data-enrollment]').length>=2,url+' enrolment panels');
  }
}
const reached=new Set(['/']);
for(const u of reached)for(const v of graph.get(u))reached.add(v);
check(reached.size===pages.size,'not reachable '+urls.filter(u=>!reached.has(u)));
assert.deepEqual(calculate('nds',{amount:1120000,mode:'gross'}),[1000000,120000,1120000]);
assert.deepEqual(calculate('nds',{amount:1000000,mode:'net'}),[1000000,120000,1120000]);
assert.deepEqual(calculate('zarplata',{amount:5000000,personal:true}),[500000,4435000,443500,4056500]);
assert.equal(calculate('zarplata',{amount:5000000,personal:false})[3],4050000);
assert.equal(calculate('zarplata',{amount:100,personal:true})[3],90);
assert.deepEqual(calculate('edinyy-nalog',{cash:1000000,bank:3000000,cashRate:600,bankRate:400}),[60000,120000,180000]);
assert.throws(()=>calculate('edinyy-nalog',{cashRate:10001,bankRate:100}));
assert.equal(parseAmount('15,58'),1558);
for(const bad of ['','-1','Infinity','1.0001','-2','1e9'])assert.throws(()=>parseAmount(bad));
assert.equal(deadlines('2027-01',true).length,3);
assert.equal(deadlines('2026-12',true).length,2);
assert.equal(deadlines('2026-12',false)[0][2],true);
console.log(pages.size,'pages',reached.size,'reachable. Issues:',errors.length,errors.slice(0,20));
if(errors.length)process.exitCode=1;
