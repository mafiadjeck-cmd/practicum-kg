// Keep the HTML immediately usable. Only copy editable data, never execute CMS markup.
(async () => {
  const dataNode = document.getElementById('site-data');
  const original = JSON.parse(dataNode.textContent);
  function lazyVideos() {
    const activate = frame => { frame.src = frame.dataset.embed; delete frame.dataset.embed; };
    const frames = document.querySelectorAll('iframe[data-embed]');
    if (!window.IntersectionObserver) return frames.forEach(activate);
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) if (isIntersecting) {
        observer.unobserve(target);
        activate(target);
      }
    }, {rootMargin:'350px'});
    frames.forEach(frame => observer.observe(frame));
  }
  lazyVideos();
  try {
    const response = await fetch('https://praktikum-cms-api.onrender.com/site?delivery=public-v1', {
      credentials:'omit', cache:'no-cache', signal:AbortSignal.timeout(45000)
    });
    if (!response.ok) return;
    const html = PraktikumVideoUrl.upgradeSocialVideo(PraktikumContacts.upgradeHome(await response.text()));
    // A detached template keeps embedded scripts and third-party media inert.
    const template = document.createElement('template');
    template.innerHTML = html;
    const incoming = template.content;
    const data = JSON.parse(incoming.querySelector('#site-data').textContent);
    if (data.schemaVersion !== 1 || !Array.isArray(data.groups) || !data.settings) return;
    const settings=data.settings;
    if(!/^\+996\d{9}$/.test(settings.phone)||!/^996\d{9}$/.test(settings.whatsapp)||
       String(settings.phoneLabel).replace(/\D/g,'')!==settings.phone.slice(1))return;
    if(![data.resources,data.questions,data.groups,data.videos].every(rows=>Array.isArray(rows)&&rows.length<=500&&rows.every(r=>r&&typeof r==='object'))||!data.questions.length)return;
    for(const item of data.resources){
      if(item.download&&(!/^[^/\\]+\.(csv|txt)$/i.test(item.download.filename)||!/^text\/(plain|csv)(;|$)/i.test(item.download.mime)))return;
    }
    const texts = new Map(Array.from(incoming.querySelectorAll('[data-content-key]'), el => [el.dataset.contentKey, el]));
    for (const el of document.querySelectorAll('[data-content-key]')) {
      const key = el.dataset.contentKey;
      const source = texts.get(key);
      if (!source || source.innerHTML === el.innerHTML) continue;
      if (['text-109','text-110','text-009','text-010'].includes(key) && /1,5 (месяц|ай)/.test(source.textContent)) continue;
      const copy = node => node.nodeName === 'BR' ? document.createElement('br') : document.createTextNode(node.textContent);
      el.replaceChildren(...Array.from(source.childNodes, copy));
    }
    const images = incoming.querySelectorAll('img');
    document.querySelectorAll('img[data-original]').forEach((img,i) => {
      const url = images[i]?.getAttribute('src');
      if (url && url !== img.dataset.original && /^(https:\/\/|data:image\/(jpeg|png|webp);base64,)/i.test(url)) img.src = url;
    });
    const contact = data.settings;
    for (const link of document.querySelectorAll('a[href]')) {
      if(link.href === 'tel:'+original.settings.phone && /^\+996\d{9}$/.test(contact.phone)) {
        link.href='tel:'+contact.phone;
        for(const child of link.childNodes) if(child.nodeType===3) child.textContent=child.textContent.replace(original.settings.phoneLabel, contact.phoneLabel);
      }
      for(const network of ['instagram','threads']) {
        if(link.href===original.settings[network] && /^https:\/\/(www\.)?(instagram\.com|threads\.(net|com))\//.test(contact[network])) link.href=contact[network];
      }
      if(link.href.startsWith('https://2gis.kg/')) {
        for (const el of link.querySelectorAll('span')) {
          const key=el.classList.contains('ky')?'addressKy':'address';
          if(el.textContent===original.settings[key] && contact[key]) el.textContent=contact[key];
        }
      }
    }
    const changed = key => JSON.stringify(data[key]) !== JSON.stringify(original[key]);
    if (changed('videos') && Array.isArray(data.videos)) {
      PraktikumVideoEditor.replaceVideos(document, data.videos);
      document.querySelectorAll('#videos iframe, #lesson-video iframe').forEach(frame=>frame.loading='lazy');
      const social = document.querySelector('iframe[src*="DdsfT9yRftn"]')?.closest('article')?.querySelector('.video-source');
      if(social && /^https:\/\/www\.instagram\.com\//.test(contact.instagram)) {
        social.href=contact.instagram;
        social.querySelector('.ru').textContent='Профиль в Instagram';
        social.querySelector('.ky').textContent='Instagram профили';
      }
    }
    if (['settings','groups','questions','resources'].some(changed)) {
      dataNode.textContent = JSON.stringify(data);
      document.dispatchEvent(new CustomEvent('content-ready',{detail:data}));
    }
  } catch (error) {
    console.warn('Показана сохранённая версия сайта.', error.name);
  }
})();
