(async function showCourseEnrollment() {
  const panel = document.querySelector('[data-enrollment], .price-note');
  if (!panel || !window.PraktikumGroups) return;

  const { program = 'basics', format = 'onsite' } = panel.dataset;
  const siteData = document.getElementById('site-data');
  let groups;
  try {
    if (siteData && !document.documentElement.hasAttribute('data-enrollment-fallback')) {
      groups = JSON.parse(siteData.textContent).groups;
    } else {
      const url = new URL('https://praktikum-cms-api.onrender.com/enrollment');
      if (format === 'online') url.searchParams.set('format', format);
      const response = await fetch(url, {
        cache: 'no-store', signal: AbortSignal.timeout(60000),
      });
      if (!response.ok) return;
      ({ groups } = await response.json());
    }
  } catch {
    return;
  }

  const group = PraktikumGroups.upcoming(groups).find(item => item.program === program && item.format === format);
  if (!group) return;

  for (const lang of ['ru', 'ky']) {
    const summary = panel.querySelector('.' + lang);
    if (!summary) continue;
    const start = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(group.start + 'T00:00:00Z'));
    const price = new Intl.NumberFormat(lang).format(Number(group.price)) + ' сом';
    summary.textContent = lang === 'ky'
      ? ['Башталышы: ' + start, 'Сабактар: ' + group.scheduleKy, 'Баасы: ' + price].join('\n')
      : ['Старт: ' + start, 'Занятия: ' + group.scheduleRu, 'Стоимость: ' + price].join('\n');
    summary.style.whiteSpace = 'pre-line';
    summary.style.overflowWrap = 'anywhere';
  }
  panel.hidden = false;
})();
