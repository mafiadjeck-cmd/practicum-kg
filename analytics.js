(function setupAnalytics() {
  if (!['practicum.kg', 'www.practicum.kg'].includes(location.hostname) || location.protocol !== 'https:') return;

  const measurementId = 'G-SZZYDDPNGE';
  const pageLocation = new URL(location.pathname, location.origin);
  const parameters = new URLSearchParams(location.search);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'utm_source_platform']) {
    if (parameters.has(key)) pageLocation.searchParams.set(key, parameters.get(key));
  }
  const pageReferrer = document.referrer ? new URL(document.referrer).origin : '';

  window.dataLayer = window.dataLayer || [];
  // Older cached pages still need their own bootstrap.
  const gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  if (!window.gtag) gtag('js', new Date());
  gtag('config', measurementId, {
    page_location: pageLocation.href,
    page_referrer: pageReferrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.append(tag);

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const url = new URL(link.href);
    if (url.protocol === 'tel:') gtag('event', 'phone_click', { send_to: measurementId });
    else if (url.hostname === 'wa.me' || url.hostname === 'api.whatsapp.com') gtag('event', 'whatsapp_click', { send_to: measurementId });
  }, true);
})();
