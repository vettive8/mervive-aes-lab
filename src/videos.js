(() => {
  const list = document.querySelector('#video-list');
  const form = document.querySelector('#video-preview');
  const status = document.querySelector('#video-status');
  const result = document.querySelector('#video-result');
  let widgets;

  function bilingual(parent, pl, en) {
    parent.replaceChildren();
    for (const [language, text] of [['pl', pl], ['en', en]]) {
      const span = document.createElement('span');
      span.className = language;
      span.textContent = text;
      parent.append(span);
    }
    return parent;
  }

  function source(value) {
    const url = new URL(value, location.href);
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Unsupported protocol');
    const xHost = /^(?:(?:www|mobile)\.)?(?:x|twitter)\.com$/i.test(url.hostname);
    const id = xHost && url.pathname.match(/^\/(?:\w+\/status|i\/(?:web\/)?status)\/(\d+)(?:\/video\/\d+)?\/?$/)?.[1];
    if (id) return { url, id };
    if (/\.(mp4|webm)$/i.test(url.pathname)) return { url };
    throw new Error('Unsupported video link');
  }

  function loadWidgets() {
    if (!widgets) {
      widgets = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const timer = setTimeout(() => reject(new Error('X timed out')), 12000);
        const fail = () => {
          clearTimeout(timer);
          script.remove();
          reject(new Error('X widget unavailable'));
        };
        script.src = 'https://platform.twitter.com/widgets.js';
        script.onload = () => {
          if (!window.twttr?.ready) return fail();
          window.twttr.ready(api => {
            clearTimeout(timer);
            resolve(api.widgets);
          });
        };
        script.onerror = fail;
        document.head.append(script);
      }).catch(error => {
        widgets = undefined;
        throw error;
      });
    }
    return widgets;
  }

  function entry(title, media) {
    const card = document.createElement('article');
    card.className = 'video-entry';
    if (title) {
      const heading = document.createElement('h2');
      heading.textContent = title;
      card.append(heading);
    }

    if (media.id) {
      const preview = document.createElement('div');
      const button = bilingual(document.createElement('button'), 'Wczytaj film z X', 'Load video from X');
      button.type = 'button';
      const message = document.createElement('p');
      message.setAttribute('aria-live', 'polite');
      message.hidden = true;
      button.addEventListener('click', async () => {
        button.disabled = true;
        message.hidden = false;
        bilingual(message, 'Wczytywanie…', 'Loading…');
        try {
          const widget = await loadWidgets();
          const rendered = await widget.createTweet(media.id, preview, {
            dnt: true, conversation: 'none', theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
          });
          if (!rendered) throw new Error('Post unavailable');
          button.hidden = true;
          message.hidden = true;
        } catch {
          button.disabled = false;
          bilingual(message, 'Podgląd niedostępny. Otwórz post na X.', 'Preview unavailable. Open the post on X.');
        }
      });
      card.append(button, message, preview);
    } else {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.src = media.url.href;
      video.setAttribute('aria-label', title || 'Video');
      card.append(video);
    }

    const link = bilingual(document.createElement('a'), ...(media.id
      ? ['Otwórz na X', 'Open on X']
      : ['Otwórz plik wideo', 'Open video file']));
    link.href = media.url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    card.append(link);
    return card;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const media = source(form.elements.namedItem('video-url').value.trim());
      const preview = entry('', media);
      result.replaceChildren(preview);
      status.replaceChildren();
      if (media.id) preview.querySelector('button').click();
    } catch {
      result.replaceChildren();
      bilingual(status, 'Wklej link do posta na X lub pliku MP4 albo WebM.', 'Paste an X post URL or a direct MP4 or WebM link.');
    }
  });

  fetch('/aes/videos.json')
    .then(response => {
      if (!response.ok) throw new Error('Catalog unavailable');
      return response.json();
    })
    .then(videos => list.replaceChildren(...videos.map(video => entry(video.title, source(video.url)))))
    .catch(() => list.append(bilingual(document.createElement('p'), 'Nie udało się wczytać filmów.', 'Could not load the video library.')));
})();
