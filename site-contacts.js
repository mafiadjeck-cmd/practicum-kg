(function (root) {
  const previousCourse = { whatsapp: '996220622221', phone: '+996220622221', phoneLabel: '+996 220 622 221' };
  const course = { whatsapp: '996220975266', phone: '+996220975266', phoneLabel: '+996 220 975 266' };
  const outsourcing = { whatsapp: '996550632221', phone: '+996550632221', phoneLabel: '+996 550 632 221' };
  const courseLabel = '<span class="i18n ru">Курсы</span><span class="i18n ky">Курстар</span>';
  const outsourcingLabel = '<span class="i18n ru">Аутсорсинг</span><span class="i18n ky">Аутсорсинг</span>';

  function upgradeSettings(settings) {
    const updated = { ...settings };
    for (const key of Object.keys(previousCourse)) {
      if (updated[key] === previousCourse[key]) updated[key] = course[key];
    }
    return updated;
  }

  function upgradeHome(html) {
    // The CMS stores complete HTML from earlier site versions.
    return html
      .replaceAll(previousCourse.phoneLabel, course.phoneLabel)
      .replaceAll(previousCourse.whatsapp, course.whatsapp)
      .replace(/<a\b(?=[^>]*\bdata-contact-purpose="services")[^>]*>/g, anchor =>
        anchor.replace(/https:\/\/wa\.me\/\d+/, 'https://wa.me/' + outsourcing.whatsapp))
      .replace(
        /<div><span class="label">WhatsApp<\/span>(<a class="mono" href="tel:[^"]+">[^<]+<\/a>)<\/div>/,
        '<div><span class="label">' + courseLabel + '</span>$1</div>\n' +
        '          </div>\n' +
        '          <div class="contact-row">\n' +
        '            <div><span class="label">' + outsourcingLabel + '</span><a class="mono" href="tel:' +
        outsourcing.phone + '">' + outsourcing.phoneLabel + '</a> · <a href="https://wa.me/' +
        outsourcing.whatsapp + '" data-contact-purpose="services" target="_blank" rel="noopener">WhatsApp</a></div>')
      .replace(/<div class="foot-links">[\s\S]*?<\/div>/, footer =>
        footer.replace(/(<a href="tel:[^"]+">)([^<]+)(<\/a>)/,
          '$1' + courseLabel + ' · $2$3\n      <a href="tel:' + outsourcing.phone + '">' +
          outsourcingLabel + ' · ' + outsourcing.phoneLabel + '</a>'))
      .replace(
        /const base='https:\/\/wa\.me\/'\+data\.settings\.whatsapp;\s*const purpose=link\.dataset\.contactPurpose;/,
        "const purpose=link.dataset.contactPurpose;\n      const base=purpose==='services'?link.href.split('?')[0]:'https://wa.me/'+data.settings.whatsapp;");
  }

  const contacts = { course, outsourcing, upgradeSettings, upgradeHome };
  if (typeof module !== 'undefined' && module.exports) module.exports = contacts;
  else root.PraktikumContacts = contacts;
})(typeof globalThis !== 'undefined' ? globalThis : window);
