const galleryApp = (() => {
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
    const closeButton = document.querySelector('.modal-close');
    
    if (!imageModal) return;

    // Close button click handler
    if (closeButton) {
      closeButton.onclick = () => closeModal();
    }

    // Click outside modal to close
    imageModal.onclick = (e) => {
      if (e.target === imageModal) {
        closeModal();
      }
    };

    // Escape key to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && imageModal.classList.contains('active')) {
        closeModal();
      }
    });
  }

  async function loadGalleryFromJson() {
    const galleryGrid = document.getElementById('galleryGrid');
    if (!galleryGrid) return;

    try {
      const data = await fetchInfoJson();
      const items = data.intrest && Array.isArray(data.intrest.gallery) ? data.intrest.gallery : [];

      if (!items.length) {
        galleryGrid.innerHTML = '<p>אין תמונות להצגה כעת.</p>';
        return;
      }

      galleryGrid.innerHTML = '';
      items.forEach(item => {
        const galleryItem = document.createElement('div');
        galleryItem.className = 'gallery-item';
        galleryItem.style.cursor = 'pointer';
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
        loadGalleryFromJson();
        setupModalHandlers();
        setupMobileNav();
      }, 50);
    });
  } else {
    // DOM already loaded
    setTimeout(() => {
      loadGalleryFromJson();
      setupModalHandlers();
      setupMobileNav();
    }, 50);
  }

  return { openModal, closeModal };
})();