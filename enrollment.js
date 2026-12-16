(() => {
  const panels = document.querySelectorAll('[data-enrollment], .price-note');
  if (!panels.length || !window.PraktikumGroups) return;
  const requests = new Map();
  const site = document.getElementById('site-data');
  async function fill(panel) {
    const { program = 'basics', format = 'onsite' } = panel.dataset;
    try {
      let groups;
      if(site) groups=JSON.parse(site.textContent).groups;
      else {
        if(!requests.has(format)) {
          const url = new URL('https://praktikum-cms-api.onrender.com/enrollment');
          if(format==='online') url.searchParams.set('format',format);
          requests.set(format, fetch(url,{cache:'no-store',signal:AbortSignal.timeout(45000)})
            .then(r=>r.ok?r.json():{}).then(payload=>payload.groups));
        }
        groups=await requests.get(format);
      }
      if(!Array.isArray(groups)) return;
      const group=PraktikumGroups.upcoming(groups).find(item=>item.program===program && item.format===format);
      if(!group) return;
      for(const lang of ['ru','ky']){
        const target=panel.querySelector('.'+lang);
        if(!target) continue;
        const date=new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(group.start+'T00:00:00Z'));
        const cost=new Intl.NumberFormat(lang).format(Number(group.price))+' сом';
        target.textContent=(lang==='ru'?['Старт: '+date,'Занятия: '+group.scheduleRu,'Стоимость: '+cost]:
          ['Башталышы: '+date,'Сабактар: '+group.scheduleKy,'Баасы: '+cost]).join('\n');
        target.style.cssText='white-space:pre-line;overflow-wrap:anywhere';
      }
      panel.hidden=false;
      panel.dataset.tuition=String(group.price);
      panel.dispatchEvent(new Event('tuition-ready'));
    } catch { /* Keep the contact option available offline. */ }
  }
  const refresh=()=>panels.forEach(fill);
  document.addEventListener('content-ready',refresh);
  refresh();
})();
