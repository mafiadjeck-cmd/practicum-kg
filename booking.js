(() => {
  const ky = document.documentElement.lang === 'ky';
  const quote = document.querySelector('[data-quote]');
  if (quote) {
    const preview = quote.querySelector('.booking-preview');
    const intro = preview.textContent;
    const contact = quote.querySelector('a.button');
    const link = new URL(contact.href);
    function update() {
      const details = Array.from(quote.querySelectorAll('select')).filter(el => el.value)
        .map(el => el.previousElementSibling.textContent + ' — ' + el.value);
      preview.textContent = [intro, ...details].join('\n');
      link.searchParams.set('text', preview.textContent);
      contact.href = link.href;
    }
    quote.addEventListener('change', update);
    window.addEventListener('pageshow', update);
    update();
    quote.querySelector('.booking-fields').hidden = false;
  }

  const box = document.querySelector('[data-budget]');
  if (!box) return;
  const [price, travel] = box.querySelectorAll('input');
  const output = box.querySelector('output');
  const money = new Intl.NumberFormat(ky ? 'ky' : 'ru', {maximumFractionDigits:2});
  function cents(input) {
    const raw = input.value.trim().replace(/[ \u00a0\u202f]/g, '');
    if (!/^\d{1,7}([.,]\d{1,2})?$/.test(raw)) return NaN;
    return Math.round(Number(raw.replace(',', '.')) * 100);
  }
  function update() {
    const fee = cents(price);
    const commute = cents(travel);
    if (!(fee > 0 && commute >= 0)) {
      output.textContent = !price.value.trim()
        ? (ky ? 'Офлайн курстун баасын жазыңыз.' : 'Укажите стоимость очного курса.')
        : (ky ? 'Курстун баасы нөлдөн чоң болсун. Жол кире жок болсо, 0 жазыңыз.' :
          'Проверьте суммы. Цена курса должна быть больше нуля. Если расходов на проезд нет, укажите 0.');
      return;
    }
    const total = fee + commute * 18;
    output.textContent = (ky ? 'Жалпы чыгым — ' : 'Всего с проездом — ') + money.format(total / 100)
      + (ky ? ' сом\nБир сабакка — ' : ' сом\nЗа одно занятие — ') + money.format(total / 1800) + ' сом';
  }
  const group = document.querySelector('article [data-enrollment]:not([data-format="online"])');
  let edited = Boolean(price.value);
  function syncPrice() {
    if (!edited && group?.dataset.tuition) price.value = group.dataset.tuition;
    update();
  }
  price.addEventListener('input', () => { edited = true; });
  box.addEventListener('input', update);
  group?.addEventListener('tuition-ready', syncPrice);
  window.addEventListener('pageshow', update);
  syncPrice();
  box.hidden = false;
})();
