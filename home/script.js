const homeApp = (() => {
  const scriptPath = document.currentScript?.src || '';
  const basePath = scriptPath.replace(/script\.js(?:\?.*)?$/, '');
  const rootUrl = new URL('..', basePath).href;

  const resolvePath = (relativePath) => new URL(relativePath, rootUrl).href;
  const resolveContentPath = (path) => {
    if (!path || typeof path !== 'string') return '';
    if (/^(https?:|\/\/|\/|data:|blob:)/i.test(path)) return path;
    return new URL(path, rootUrl).href;
  };

  function parseNewsDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const parts = dateStr.split(' ');
    if (parts.length < 2) return null;
    const [time, date] = parts;
    const timeParts = time.split(':');
    const dateParts = date.split('/');
    if (timeParts.length < 2 || dateParts.length < 3) return null;
    const [hours, mins] = timeParts;
    const [day, month, year] = dateParts;
    return new Date(year, month - 1, day, hours, mins);
  }

  function getMinutesAgo(dateStr) {
    const pubDate = parseNewsDate(dateStr);
    if (!pubDate || isNaN(pubDate)) return null;
    const now = new Date();
    const diffMs = now - pubDate;
    return Math.floor(diffMs / (1000 * 60));
  }

  function shouldShowNews(item, autoDelete) {
    if (item.date === true) return true;
    if (!item.date || typeof item.date !== 'string') return false;
    if (autoDelete === false) return true;
    const minutesAgo = getMinutesAgo(item.date);
    if (minutesAgo === null) return false;
    const hoursAgo = minutesAgo / 60;
    return hoursAgo <= autoDelete;
  }

  async function fetchInfoJson() {
    const response = await fetch(resolvePath('info.json'));
    if (!response.ok) throw new Error('Unable to load info.json');
    return response.json();
  }

  function createNewsCard(item, index) {
    const card = document.createElement('div');
    card.className = 'card home-news-card';
    card.id = `news-${index + 1}`;

    const imagePath = typeof item.image === 'string' ? item.image : '';
    const img = imagePath ? document.createElement('img') : null;
    if (img) {
      img.src = resolveContentPath(item.image);
      img.alt = item.title || 'תמונת חדשות';
    }

    const cardBody = document.createElement('div');
    cardBody.className = 'card-body';

    const title = document.createElement('h3');
    title.textContent = item.title || '';
    cardBody.appendChild(title);

    const text = document.createElement('p');
    text.className = 'card-text';
    const combinedText = [item.subtitle, item.content].filter(Boolean).join(' ');
    text.textContent = combinedText;
    cardBody.appendChild(text);

    card.appendChild(cardBody);
    if (img) {
      card.appendChild(img);
    }

    return card;
  }

  async function loadHomeNews() {
    const newsList = document.getElementById('newsList');
    if (!newsList) return;

    try {
      const data = await fetchInfoJson();
      // Look for data.news first, fall back to data.intrest.weeklynews if data.news is empty or undefined
      let newsItems = Array.isArray(data.news) ? data.news : [];
      if (newsItems.length === 0 && data.intrest && Array.isArray(data.intrest.weeklynews)) {
        newsItems = data.intrest.weeklynews;
      }
      
      const autoDelete = data.autoDeleteNews !== undefined ? data.autoDeleteNews : false;
      const filteredItems = newsItems.filter(item => shouldShowNews(item, autoDelete));

      newsList.innerHTML = '';
      if (!filteredItems.length) {
        newsList.innerHTML = '<p>אין חדשות להצגה כעת.</p>';
        return;
      }

      // Display up to 3 news items on homepage
      filteredItems.slice(0, 3).forEach((item, index) => {
        const link = document.createElement('a');
        link.href = `${resolvePath('news/#news-')}${index + 1}`;
        link.appendChild(createNewsCard(item, index));
        newsList.appendChild(link);
      });
    } catch (error) {
      console.error('News load failed:', error);
      newsList.innerHTML = '<p>שגיאה בטעינת החדשות.</p>';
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
        loadHomeNews();
        setupMobileNav();
      }, 50);
    });
  } else {
    // DOM already loaded
    setTimeout(() => {
      loadHomeNews();
      setupMobileNav();
    }, 50);
  }
})();
