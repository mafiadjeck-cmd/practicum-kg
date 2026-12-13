var langBtns = document.querySelectorAll('.lang-btn');
  function setLanguage(lang){
    lang = lang === 'ky' ? 'ky' : 'ru';
    document.documentElement.setAttribute('lang-mode',lang);
    document.documentElement.lang=lang;
    langBtns.forEach(function(b){var active=b.dataset.lang===lang;b.classList.toggle('is-active',active);b.setAttribute('aria-pressed',String(active));});
    document.querySelector('.float-cta')?.setAttribute('aria-label',lang==='ky'?'WhatsAppка жазуу':'Написать в WhatsApp');
    try{localStorage.setItem('praktikum-language',lang);}catch(e){}
  }
  langBtns.forEach(function(b){b.addEventListener('click',function(){setLanguage(b.dataset.lang);});});
  var preferredLang=new URLSearchParams(location.search).get('lang');
  if(preferredLang==='ru'||preferredLang==='ky')setLanguage(preferredLang);
  else try{setLanguage(localStorage.getItem('praktikum-language')||'ru');}catch(e){setLanguage('ru');}
  var burger=document.getElementById('burgerBtn');
  var header=document.getElementById('siteHeader');
  function closeMenu(){header.classList.remove('nav-open');burger.setAttribute('aria-expanded','false');}
  var menu=document.getElementById('mainMenu');
  burger.addEventListener('click',function(event){
    var open=!header.classList.contains('nav-open');
    header.classList.toggle('nav-open',open);
    burger.setAttribute('aria-expanded',String(open));
    if(open&&event.detail===0)menu.querySelector('a')?.focus();
  });
  menu.querySelectorAll('a').forEach(function(link){
    link.addEventListener('click',function(event){
      var fromOpenMenu=header.classList.contains('nav-open');
      closeMenu();
      if(!fromOpenMenu||event.detail!==0)return;
      var section=document.getElementById(link.getAttribute('href').slice(1));
      var title=section?.querySelector('h2')||section;
      if(!title)return;
      title.setAttribute('tabindex','-1');
      requestAnimationFrame(function(){title.focus({preventScroll:true});});
    });
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&header.classList.contains('nav-open')){closeMenu();burger.focus();}});
  window.matchMedia('(max-width:1110px)').addEventListener('change',closeMenu);
