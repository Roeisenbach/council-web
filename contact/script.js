const contactApp = (() => {
  const scriptPath = document.currentScript?.src || '';
  const basePath = scriptPath.replace(/script\.js(?:\?.*)?$/, '');
  const rootUrl = new URL('..', basePath).href;

  const resolvePath = (relativePath) => new URL(relativePath, rootUrl).href;

  async function fetchInfoJson() {
    const response = await fetch(resolvePath('info.json'));
    if (!response.ok) throw new Error('Unable to load info.json');
    return response.json();
  }

  async function updateContactLinks() {
    const waLink = document.getElementById('whatsappLink');
    const igLink = document.getElementById('instagramLink');

    try {
      const data = await fetchInfoJson();
      const info = data.contact?.info || {};

      if (waLink) {
        const rawWa = info.whatsapp || '050-318-8704';
        // Format to wa.me (strip non-digits, replace leading 0 with 972)
        const cleanWa = rawWa.replace(/\D/g, '');
        const waNumber = cleanWa.startsWith('0') ? '972' + cleanWa.slice(1) : cleanWa;
        
        waLink.textContent = rawWa;
        waLink.href = `https://wa.me/${waNumber}`;
      }

      if (igLink) {
        const rawIg = info.instagram || 'teen.jlm';
        // Strip '@' if present
        const cleanIg = rawIg.replace(/^@/, '');
        
        igLink.textContent = `@${cleanIg}`;
        igLink.href = `https://instagram.com/${cleanIg}`;
      }

    } catch (error) {
      console.error('Failed to load contact info:', error);
      if (waLink) {
        waLink.textContent = '050-318-8704';
        waLink.href = 'https://wa.me/972503188704';
      }
      if (igLink) {
        igLink.textContent = '@teen.jlm';
        igLink.href = 'https://instagram.com/teen.jlm';
      }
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
        updateContactLinks();
        setupMobileNav();
      }, 50);
    });
  } else {
    setTimeout(() => {
      updateContactLinks();
      setupMobileNav();
    }, 50);
  }
})();