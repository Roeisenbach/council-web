const app = (() => {
  const scriptPath = document.currentScript?.src || '';
  const basePath = scriptPath.replace(/script\.js(?:\?.*)?$/, '');
  const resolvePath = (relativePath) => new URL(relativePath, basePath).href;
  const resolveContentPath = (path) => {
    if (!path || typeof path !== 'string') return '';
    if (/^(https?:|\/\/|\/|data:|blob:)/i.test(path)) return path;
    return resolvePath(path);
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
    // Respect bolian flag
    if (item.bolian === false) return false;
    if (item.bolian === true) return true;
    // Existing date based logic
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

  function createNewsCard(item, index, options = {}) {
    const { showTime = true, showDate = true, homeLayout = false } = options;
    const card = document.createElement('div');
    card.className = homeLayout ? 'card home-news-card' : 'card';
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

    const minutesAgo = getMinutesAgo(item.date);
    if (showTime && minutesAgo !== null && item.date !== true) {
      const timeEl = document.createElement('p');
      timeEl.className = 'card-time';
      if (minutesAgo < 60) {
        timeEl.textContent = `לפני ${minutesAgo} דקות`;
      } else {
        const hoursAgo = Math.floor(minutesAgo / 60);
        timeEl.textContent = `לפני ${hoursAgo} שעות`;
      }
      cardBody.appendChild(timeEl);
    }

    if (showDate && item.date && typeof item.date === 'string') {
      const dateEl = document.createElement('p');
      dateEl.className = 'card-date';
      dateEl.textContent = item.date;
      cardBody.appendChild(dateEl);
    }

    const text = document.createElement('p');
    text.className = 'card-text';
    const combinedText = [item.subtitle, item.content].filter(Boolean).join(' ');
    text.textContent = combinedText;
    cardBody.appendChild(text);

    if (homeLayout && img) {
      card.appendChild(cardBody);
      card.appendChild(img);
    } else {
      card.appendChild(cardBody);
      if (img) card.appendChild(img);
    }

    return card;
  }

  async function loadHomeNews() {
    const newsList = document.getElementById('newsList');
    if (!newsList) return;

    try {
      const data = await fetchInfoJson();
      const newsItems = Array.isArray(data.news) ? data.news : [];
      const autoDelete = data.autoDeleteNews !== undefined ? data.autoDeleteNews : false;
      const filteredItems = newsItems.filter(item => shouldShowNews(item, autoDelete));

      newsList.innerHTML = '';
      if (!filteredItems.length) {
        newsList.innerHTML = '<p>אין חדשות להצגה כעת.</p>';
        return;
      }

      filteredItems.forEach((item, index) => {
        const link = document.createElement('a');
        link.href = `${resolvePath('news/#news-')}${index + 1}`;
        link.appendChild(createNewsCard(item, index, { showTime: false, showDate: false, homeLayout: true }));
        newsList.appendChild(link);
      });
    } catch (error) {
      console.error('News load failed:', error);
      newsList.innerHTML = '<p>שגיאה בטעינת החדשות.</p>';
    }
  }

  async function loadAllNews() {
    const newsList = document.getElementById('newsList');
    if (!newsList) return;

    try {
      const data = await fetchInfoJson();
      const newsItems = Array.isArray(data.news) ? data.news : [];
      const autoDelete = data.autoDeleteNews !== undefined ? data.autoDeleteNews : false;
      const filteredItems = newsItems.filter(item => shouldShowNews(item, autoDelete));

      newsList.innerHTML = '';
      if (!filteredItems.length) {
        newsList.innerHTML = '<p>אין חדשות להצגה כעת.</p>';
        return;
      }

      filteredItems.forEach((item, index) => {
        newsList.appendChild(createNewsCard(item, index));
      });

      if (window.location.hash) {
        const targetId = window.location.hash.slice(1);
        const targetElement = document.getElementById(targetId);
        if (targetElement) {
          setTimeout(() => targetElement.scrollIntoView({ behavior: 'smooth' }), 100);
        }
      }
    } catch (error) {
      console.error('News load failed:', error);
      newsList.innerHTML = '<p>שגיאה בטעינת החדשות.</p>';
    }
  }

  async function loadGalleryFromJson() {
    const galleryGrid = document.getElementById('galleryGrid');
    if (!galleryGrid) return;

    try {
      const data = await fetchInfoJson();
      const items = Array.isArray(data.gallery) ? data.gallery : [];

      if (!items.length) {
        galleryGrid.innerHTML = '<p>אין תמונות להצגה כעת.</p>';
        return;
      }

      galleryGrid.innerHTML = '';
      items.forEach(item => {
        const galleryItem = document.createElement('div');
        galleryItem.className = 'gallery-item';
        galleryItem.onclick = function () {
          openModal(this);
        };

        const img = document.createElement('img');
        img.src = resolveContentPath(item.src);
        img.alt = item.description || item.title || 'תמונה';
        galleryItem.appendChild(img);

        const info = document.createElement('div');
        info.className = 'gallery-item-info';

        const title = document.createElement('h3');
        title.className = 'gallery-item-title';
        title.textContent = item.title || '';
        info.appendChild(title);

        const date = document.createElement('p');
        date.className = 'gallery-item-date';
        date.textContent = item.date || '';
        info.appendChild(date);

        galleryItem.appendChild(info);
        galleryGrid.appendChild(galleryItem);
      });
    } catch (error) {
      console.error('Gallery load failed:', error);
    }
  }

  function openModal(element) {
    const modal = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');
    const img = element.querySelector('img');
    if (!modal || !modalImage || !img) return;

    modalImage.src = img.src;
    modalImage.alt = img.alt || 'תמונה';
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const modal = document.getElementById('imageModal');
    if (!modal) return;
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
  }

  function setupModalHandlers() {
    const imageModal = document.getElementById('imageModal');
    if (!imageModal) return;

    imageModal.addEventListener('click', function (e) {
      if (e.target === this) {
        closeModal();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeModal();
      }
    });
  }

  function init() {
    const page = document.body.dataset.page;
    if (page === 'home') {
      loadHomeNews();
    }
    if (page === 'news') {
      loadAllNews();
    }
    if (page === 'gallery') {
      loadGalleryFromJson();
      setupModalHandlers();
    }
    if (page === 'home' || page === 'gallery' || page === 'news') {
      setupModalHandlers();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
