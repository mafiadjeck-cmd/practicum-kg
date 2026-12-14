'use strict';
const youtubeHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com']);
const embedHosts = new Set(['youtube-nocookie.com', 'www.youtube-nocookie.com']);
const youtubeId = /^[A-Za-z0-9_-]{11}$/;

function parseVideoUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;

  if (url.hostname === 'instagram.com' || url.hostname === 'www.instagram.com') {
    const match = url.pathname.match(/^\/(p|reel)\/([A-Za-z0-9_-]{5,32})\/?$/);
    if (!match) return null;
    const href = 'https://www.instagram.com/' + match[1] + '/' + match[2] + '/';
    return { kind: 'instagram', src: href + 'embed/', href };
  }

  let id;
  if (url.hostname === 'youtu.be') {
    id = url.pathname.split('/').at(1);
  } else if (youtubeHosts.has(url.hostname)) {
    id = url.pathname === '/watch'
      ? url.searchParams.get('v')
      : url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)\/?$/)?.[1];
  } else if (embedHosts.has(url.hostname)) {
    id = url.pathname.match(/^\/embed\/([^/]+)\/?$/)?.[1];
  } else if (/\.(mp4|webm)$/i.test(url.pathname)) {
    return { kind: 'file', src: url.href, href: url.href };
  }

  if (!youtubeId.test(id ?? '')) return null;
  return {
    kind: 'youtube',
    src: 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1',
    href: 'https://www.youtube.com/watch?v=' + id,
  };
}

const practicumReel = /^https:\/\/www\.instagram\.com\/(?:p|reel)\/DdsfT9yRftn\/$/;
const originalVideoTitle = 'Ролик «Практикума»';
const originalVideoTitleKy = '«Практикумдун» видеосу';
const socialTitle = 'Наши соцсети';
const socialTitleKy = 'Биз социалдык тармактарда';

function upgradeSocialVideo(html) {
  const profile = html.match(/"instagram":"(https:\/\/www\.instagram\.com\/[A-Za-z0-9_.]+\/)"/)?.[1] ||
    'https://www.instagram.com/practikum_buhgalter.kg/';
  // Earlier CMS publications include both fullscreen permissions on the same player.
  return html
    .replace(/<iframe\b[^>]*>/gi, frame => {
      if (!/\sallow=["'][^"']*\bfullscreen\b/i.test(frame)) return frame;
      return frame.replace(/\sallowfullscreen(?:=["'](?:allowfullscreen)?["'])?(?=\s|>)/i, '');
    })
    .replace(/<section\b(?=[^>]*\bid="videos")[^>]*>[\s\S]*?<\/section>/, gallery =>
      gallery.replace(/<article\b[^>]*>[\s\S]*?<\/article>/g, card => {
        if (!/src="https:\/\/www\.instagram\.com\/(?:p|reel)\/DdsfT9yRftn\/embed\/"/.test(card)) return card;
        return card
          .replace('>' + originalVideoTitle + '</span>', '>' + socialTitle + '</span>')
          .replace('>' + originalVideoTitleKy + '</span>', '>' + socialTitleKy + '</span>')
          .replace('title="' + originalVideoTitle + '"', 'title="Кому подойдёт курс «Бухгалтер на едином налоге»"')
          .replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, anchor =>
            anchor.replace(/href="([^"]+)"/, (href, url) =>
              practicumReel.test(url) ? 'href="' + profile + '"' : href)
              .replace('>Открыть в Instagram</span>', '>Профиль в Instagram</span>')
              .replace('>Instagram’дан ачуу</span>', '>Instagram профили</span>'));
      }))
    .replace(/(<script\b[^>]*\bid="site-data"[^>]*>)([\s\S]*?)(<\/script>)/, (script, open, json, close) => {
      const data = JSON.parse(json);
      const entry = data.videos?.find(video => practicumReel.test(video.url) && !['lesson', 'esf'].includes(video.placement));
      if (!entry || (entry.title !== originalVideoTitle && entry.titleKy !== originalVideoTitleKy)) return script;
      if (entry.title === originalVideoTitle) entry.title = socialTitle;
      if (entry.titleKy === originalVideoTitleKy) entry.titleKy = socialTitleKy;
      return open + JSON.stringify(data).replace(/</g, '\\u003c') + close;
    });
}

globalThis.PraktikumVideoUrl = { parseVideoUrl, upgradeSocialVideo };
