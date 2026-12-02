(() => {
  const view = document.querySelector('[data-course-films]');
  const lessons = view.querySelector('select');
  const list = view.querySelector('.video-list');
  const status = view.querySelector('output');

  function localized(parent, polish, english) {
    for (const [language, text] of [['pl', polish], ['en', english]]) {
      const span = document.createElement('span');
      span.className = language;
      span.textContent = text;
      parent.append(span);
    }
  }

  function film(entry) {
    const card = document.createElement('article');
    card.className = 'video-entry';
    const title = document.createElement('h2');
    title.textContent = entry.title || entry.id;
    card.append(title);
    if (entry.title) {
      const id = document.createElement('p');
      id.textContent = entry.id;
      card.append(id);
    }
    const video = document.createElement('video');
    video.src = entry.url;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    video.setAttribute('aria-label', entry.title || entry.id);
    card.append(video);
    return card;
  }

  async function load() {
    try {
      const response = await fetch('/aes/course-films/' + view.dataset.courseFilms + '.json');
      if (!response.ok) throw new Error('Film catalog unavailable');
      const entries = await response.json();
      const names = JSON.parse(view.dataset.lessonNames);
      const groups = Map.groupBy(entries, entry => entry.lesson);
      function render() {
        const number = Number(lessons.value);
        const collection = groups.get(number);
        if (!collection) return;
        list.replaceChildren(...collection.map(film));
        status.replaceChildren();
        localized(status,
          `Lekcja ${number} · ${collection.length} / ${entries.length} filmów`,
          `Lesson ${number} · ${collection.length} of ${entries.length} films`);
        history.replaceState(null, '', '#lesson-' + number);
      }
      function labels() {
        for (const option of lessons.options) {
          const number = Number(option.value);
          const title = names[number]?.[document.documentElement.lang === 'pl' ? 'pl' : 'en'];
          option.textContent = title || String(number);
        }
      }
      for (const number of groups.keys()) lessons.add(new Option(String(number), String(number)));
      const requested = Number(location.hash.replace('#lesson-', ''));
      if (groups.has(requested)) lessons.value = String(requested);
      lessons.disabled = false;
      lessons.addEventListener('change', render);
      new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      labels();
      render();
    } catch {
      localized(status, 'Nie udało się wczytać katalogu filmów.', 'Could not load the film catalog.');
    }
  }

  load();
})();
