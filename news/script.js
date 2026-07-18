const newsApp = (() => {
  const scriptPath = document.currentScript?.src || '';
  const basePath = scriptPath.replace(/script\.js(?:\?.*)?$/, '');
  const rootUrl = new URL('..', basePath).href;

  const resolvePath = (relativePath) => new URL(relativePath, rootUrl).href;
  const resolveContentPath = (path) => {
    if (!path || typeof path !== 'string') return '';
    if (/^(https?:|\/\/|\/|data:|blob:)/i.test(path)) return path;
    return new URL(path, rootUrl).href;
  };

  async function fetchInfoJson() {
    const response = await fetch(resolvePath('info.json'));
    if (!response.ok) throw new Error('Unable to load info.json');
    return response.json();
  }

  function createWeeklyCard(item, index) {
    const card = document.createElement('article');
    card.className = 'card';
    card.id = `weekly-news-${index + 1}`;
    card.style.marginBottom = '20px';

    const title = document.createElement('h3');
    title.textContent = item.title || '';
    card.appendChild(title);

    if (item.date && typeof item.date === 'string') {
      const dateEl = document.createElement('p');
      dateEl.className = 'card-date';
      dateEl.textContent = item.date;
      dateEl.style.color = 'rgba(0,0,0,0.5)';
      dateEl.style.fontSize = '0.85rem';
      dateEl.style.margin = '4px 0 10px 0';
      card.appendChild(dateEl);
    }

    const subtitle = document.createElement('p');
    subtitle.className = 'card-subtitle';
    subtitle.style.fontWeight = '600';
    subtitle.textContent = item.subtitle || '';
    card.appendChild(subtitle);

    if (item.content) {
      const text = document.createElement('p');
      text.className = 'card-text';
      text.textContent = item.content;
      card.appendChild(text);
    }

    const imagePath = typeof item.image === 'string' ? item.image : '';
    if (imagePath) {
      const img = document.createElement('img');
      img.src = resolveContentPath(item.image);
      img.alt = item.title || 'תמונת עדכון';
      img.style.width = '100%';
      img.style.maxHeight = '300px';
      img.style.objectFit = 'cover';
      img.style.marginTop = '12px';
      card.appendChild(img);
    }

    return card;
  }

  function createStoryCard(item, index) {
    const card = document.createElement('article');
    card.className = 'card';
    card.id = `story-${index + 1}`;
    card.style.marginBottom = '20px';

    const title = document.createElement('h3');
    title.textContent = item.title || '';
    card.appendChild(title);

    const meta = document.createElement('p');
    meta.className = 'card-date';
    meta.style.color = 'rgba(0,0,0,0.5)';
    meta.style.fontSize = '0.85rem';
    meta.style.margin = '4px 0 10px 0';
    
    const dateText = item.date || '';
    const writerText = item.writer ? `נכתב ע"י ${item.writer}` : '';
    meta.textContent = [writerText, dateText].filter(Boolean).join(' | ');
    card.appendChild(meta);

    const text = document.createElement('p');
    text.className = 'card-text';
    text.textContent = item.story || item.content || '';
    card.appendChild(text);

    return card;
  }

  async function loadNewsPageData() {
    const weeklyList = document.getElementById('weeklyList');
    const storiesList = document.getElementById('storiesList');
    const galleryGrid = document.getElementById('galleryPreviewGrid');

    try {
      const data = await fetchInfoJson();

      // 1. Load Weekly News
      if (weeklyList) {
        let weeklyItems = [];
        if (data.intrest && Array.isArray(data.intrest.weeklynews)) {
          weeklyItems = data.intrest.weeklynews;
        } else if (Array.isArray(data.news)) {
          weeklyItems = data.news;
        }

        weeklyList.innerHTML = '';
        if (weeklyItems.length === 0) {
          weeklyList.innerHTML = '<p>אין עדכונים שבועיים להצגה כעת.</p>';
        } else {
          weeklyItems.forEach((item, index) => {
            // If 'date' is a boolean, true = keep, false = hide
            if (typeof item.date === 'boolean' && item.date === false) return;
            // Respect bolian flag: true = show, false = hide, undefined = show
            if (item.bolian === false) return;
            weeklyList.appendChild(createWeeklyCard(item, index));
          });
        }
      }

      // 2. Load Stories
      if (storiesList) {
        const storyItems = data.intrest && Array.isArray(data.intrest.stories) ? data.intrest.stories : [];
        storiesList.innerHTML = '';
        if (storyItems.length === 0) {
          storiesList.innerHTML = '<p>אין כתבות להצגה כעת.</p>';
        } else {
          storyItems.forEach((item, index) => {
            storiesList.appendChild(createStoryCard(item, index));
          });
        }
      }

      // 3. Load Gallery Preview
      if (galleryGrid) {
        const galleryItems = data.intrest && Array.isArray(data.intrest.gallery) ? data.intrest.gallery : [];
        galleryGrid.innerHTML = '';
        if (galleryItems.length === 0) {
          galleryGrid.innerHTML = '<p>אין תמונות להצגה כעת.</p>';
        } else {
          // Show up to 3 images as preview
          galleryItems.slice(0, 3).forEach(item => {
            const galleryItem = document.createElement('div');
            galleryItem.className = 'gallery-item';

            const img = document.createElement('img');
            img.src = resolveContentPath(item.src);
            img.alt = item.description || item.title || 'תמונה';
            img.style.height = '180px';
            galleryItem.appendChild(img);

            const info = document.createElement('div');
            info.className = 'gallery-item-info';
            info.style.padding = '8px 12px';

            const title = document.createElement('h3');
            title.className = 'gallery-item-title';
            title.style.fontSize = '0.92rem';
            title.textContent = item.title || '';
            info.appendChild(title);

            galleryItem.appendChild(info);
            galleryGrid.appendChild(galleryItem);
          });
        }
      }

    } catch (error) {
      console.error('Failed to load news page data:', error);
      if (weeklyList) weeklyList.innerHTML = '<p>שגיאה בטעינת העדכונים.</p>';
      if (storiesList) storiesList.innerHTML = '<p>שגיאה בטעינת הכתבות.</p>';
    }
  }

  function setupMobileNav() {
    const toggleButton = document.querySelector('.nav-toggle');
    const nav = document.querySelector('.header-line');
    
    if (!toggleButton || !nav) {
      console.warn('Navigation elements not found');
      return;
    }

    const updateAria = (open) => {
      document.body.classList.toggle('nav-open', open);
      toggleButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    // Toggle button click
    toggleButton.addEventListener('click', (e) => {
      e.stopPropagation();
      updateAria(!document.body.classList.contains('nav-open'));
    });

    // Navigation links click
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        updateAria(false);
      });
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (document.body.classList.contains('nav-open')) {
        const target = e.target;
        if (!nav.contains(target) && target !== toggleButton) {
          updateAria(false);
        }
      }
    });
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        loadNewsPageData();
        setupMobileNav();
      }, 50);
    });
  } else {
    // DOM already loaded
    setTimeout(() => {
      loadNewsPageData();
      setupMobileNav();
    }, 50);
  }
})();