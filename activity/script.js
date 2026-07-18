const activityApp = (() => {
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

  function createNewsCard(item, index) {
    const card = document.createElement('div');
    card.className = 'card home-news-card';
    card.id = `activity-news-${index + 1}`;

    const imagePath = typeof item.image === 'string' ? item.image : '';
    const img = imagePath ? document.createElement('img') : null;
    if (img) {
      img.src = resolveContentPath(item.image);
      img.alt = item.title || 'תמונת עדכון';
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

  async function loadWeeklyUpdates() {
    const list = document.getElementById('weeklyActivityList');
    if (!list) return;

    try {
      const data = await fetchInfoJson();
      let weekly = [];
      if (data.intrest && Array.isArray(data.intrest.weeklynews)) {
        weekly = data.intrest.weeklynews;
      } else if (Array.isArray(data.news)) {
        weekly = data.news;
      }

      list.innerHTML = '';
      if (!weekly.length) {
        list.innerHTML = '<p>אין עדכונים שבועיים זמינים כעת.</p>';
        return;
      }

      // Display up to 2 items
      weekly.slice(0, 2).forEach((item, index) => {
        const link = document.createElement('a');
        link.href = `../news/#news-${index + 1}`;
        link.appendChild(createNewsCard(item, index));
        list.appendChild(link);
      });
    } catch (error) {
      console.error('Failed to load weekly updates:', error);
      list.innerHTML = '<p>שגיאה בטעינת העדכונים.</p>';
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

  // Initialize
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => {
        loadWeeklyUpdates();
        setupMobileNav();
      }, 50);
    });
  } else {
    setTimeout(() => {
      loadWeeklyUpdates();
      setupMobileNav();
    }, 50);
  }
})();
