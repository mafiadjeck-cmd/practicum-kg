(() => {
  const query=new URLSearchParams(location.search);
  const language=query.get('lang');
  const links=document.querySelectorAll('a[data-locale]');
  const current=document.documentElement.lang;
  function update(){
    for(const link of links){
      const target=new URL(link.href);
      target.search=location.search;
      target.searchParams.delete('lang');
      target.hash=location.hash;
      link.href=target.href;
    }
  }
  update();
  window.addEventListener('hashchange',update);
  if(language && current!==language){
    const target=Array.from(links).find(link=>link.dataset.locale===language);
    if(target) location.replace(target.href);
  }
})();
