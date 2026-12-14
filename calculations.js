// Monetary values are integer tyiyn. Rates are hundredths of one percent.
const rules = {
  checked:'2026-12-14', review:'2027-01-01', vat:1200, personal:65000, insurance:1000, income:1000,
  other:[600,400], trade:[400,200]
};
function portion(sum, rate, denominator=10000){
  return Math.floor((sum*rate+denominator/2)/denominator);
}
function parseAmount(value){
  const cleaned=String(value).trim().replace(',','.');
  if(!/^\d{1,9}(\.\d{1,2})?$/.test(cleaned)) throw Error('amount');
  return Math.round(Number(cleaned)*100);
}
function calculate(kind,v){
  if(kind==='nds'){
    const tax=portion(v.amount,rules.vat,v.mode==='gross'?10000+rules.vat:10000);
    const base=v.mode==='gross'?v.amount-tax:v.amount;
    return [base,tax,base+tax];
  }
  if(kind==='zarplata'){
    const fee=portion(v.amount,rules.insurance);
    const base=Math.max(0,v.amount-fee-(v.personal?rules.personal:0));
    const tax=portion(base,rules.income);
    return [fee,base,tax,v.amount-fee-tax];
  }
  if(kind==='edinyy-nalog'){
    if(v.cashRate>10000||v.bankRate>10000) throw Error('rate');
    const cash=portion(v.cash,v.cashRate),bank=portion(v.bank,v.bankRate);
    return [cash,bank,cash+bank];
  }
}
function deadlines(month,quarterly){
  const [year,m]=month.split('-').map(Number);
  if(year<2026||year>2099||!Number.isInteger(m)||m<1||m>12) throw Error('month');
  const rows=[];
  function add(id,day){
    const date=new Date(Date.UTC(year,m-1,day));
    rows.push([id,date,date.getUTCDay()===0||date.getUTCDay()===6]);
  }
  if(!quarterly||m%3===1) add(quarterly?'quarter':'month',20);
  add('import',20);
  add('vat',25);
  return rows;
}
if(typeof module!=='undefined') module.exports={calculate,parseAmount,deadlines,rules};
if(typeof document!=='undefined'){
  const form=document.querySelector('[data-tool]');
  const ky=document.documentElement.lang==='ky';
  const t=(a,b)=>ky?b:a;
  const output=document.querySelector('#output');
  const kind=form?.dataset.tool;
  const formatter=new Intl.NumberFormat(ky?'ky-KG':'ru-KG',{minimumFractionDigits:2,maximumFractionDigits:2});
  const money=n=>formatter.format(n/100)+' сом';
  const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bishkek',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const warning=document.querySelector('#policy-warning');
  if(warning && now>=rules.review) warning.hidden=false;
  const field=name=>form.elements.namedItem(name);
  const monthNames=new Intl.DateTimeFormat(ky?'ky-KG':'ru-KG',{month:'long',year:'numeric',timeZone:'UTC'});
  function row(label,value){
    const el=document.createElement('div'),a=document.createElement('dt'),b=document.createElement('dd');
    a.textContent=label;b.textContent=value;el.append(a,b);output.append(el);
  }
  function render(){
    output.replaceChildren();
    try {
      if(kind==='kalendar'){
        const month=field('period').value;
        const names={month:t('Единый налог за месяц','Бир айлык бирдиктүү салык'),quarter:t('Единый налог за квартал','Чейректик бирдиктүү салык'),import:t('Импорт из ЕАЭС','ЕАЭБден импорт'),vat:t('НДС по внутренним поставкам','Ички жеткирүүлөрдүн КНСи')};
        for(const [id,date,weekend] of deadlines(month,field('frequency').value==='quarter')){
          const period=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()-1,1));
          const label=id==='quarter'?'Q'+(Math.floor(period.getUTCMonth()/3)+1)+' '+period.getUTCFullYear():monthNames.format(period);
          row(names[id]+' · '+label,date.toLocaleDateString('ru-RU',{timeZone:'UTC'})+(weekend?t(' · сб/вс, проверьте перенос',' · ишемби/жекшемби, жылышын тактаңыз'):''));
        }
        return;
      }
      const v={};
      for(const control of form.querySelectorAll('[name]')){
        v[control.name]=control.type==='checkbox'?control.checked:control.tagName==='SELECT'?control.value:parseAmount(control.value);
      }
      const result=calculate(kind,v);
      const labels=output.dataset.labels.split('|');
      result.forEach((sum,i)=>row(labels[i],money(sum)));
    } catch(error) {
      output.textContent=kind==='kalendar'?t('Выберите месяц с 2026 по 2099 год.','2026–2099-жылдардын бир айын тандаңыз.'):
        t('Введите суммы от 0 до 999999999,99 без пробелов, ставки от 0 до 100%. Допустимы две цифры после запятой.','Сумманы 0дөн 999999999,99га чейин боштуксуз, ченди 0дөн 100%га чейин жазыңыз. Үтүрдөн кийин эки санга чейин.');
    }
  }
  if(kind==='test'){
    form.addEventListener('submit',e=>{
      e.preventDefault();
      let score=0;
      for(const value of new FormData(form).values()) score+=Number(value);
      const msg=score>=8?t('Вам близки задачи бухгалтера. Проверьте себя на сверке склада в 1С.','Бухгалтердин ишине кызыгууңуз бар. 1Сте кампаны текшерип көрүңүз.'):
        score>=4?t('Начните с одного документа и сравните суммы. Заметьте, нравится ли вам искать расхождения.','Бир документтен баштап, суммаларды салыштырыңыз. Айырма издөө сизге жагабы?'):
        t('Попробуйте короткий урок до записи. Обсудите с преподавателем, какие задачи вам интересны.','Жазылардан мурун кыска сабакты байкап көрүңүз. Кызыккан тапшырмаларды мугалим менен талкуулаңыз.');
      output.textContent=score+' / 10. '+msg;output.focus();
    });
    form.addEventListener('change',()=>output.textContent='');
    form.addEventListener('reset',()=>output.textContent='');
  }else if(form){
    if(kind==='kalendar') field('period').value=now.slice(0,7);
    if(kind==='edinyy-nalog'){
      field('scenario').addEventListener('change',()=>{
        const rates=rules[field('scenario').value];
        if(rates){field('cashRate').value=rates[0]/100; field('bankRate').value=rates[1]/100}
        render();
      });
      for(const key of ['cashRate','bankRate']) field(key).addEventListener('input',()=>field('scenario').value='manual');
    }
    form.addEventListener('input',render);
    form.addEventListener('submit',e=>{e.preventDefault();render();output.focus()});
    render();
  }
}
