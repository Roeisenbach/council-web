const aboutApp = (() => {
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

  async function init() {
    const aboutTextContainer = document.getElementById('aboutText');
    const whatisTextContainer = document.getElementById('whatisText');
    const crewGrid = document.getElementById('crewGrid');

    try {
      const data = await fetchInfoJson();

      // Render About Council
      if (aboutTextContainer) {
        const aboutJson = data.aboutus?.about || '';
        aboutTextContainer.innerHTML = `
          <p>${aboutJson}</p>
          <p>לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית. כלרשק ערשקולס מוראק, סוולט פאטוריקס איוולוטה סולארים להאמית. גולר מנפרטס כתרשב אוהב שוקולד וסושי, מנטק סולומונים קולורס דולור. מועצת התלמידים מייצגת את בני הנוער ומקדמת עשייה חברתית, יזמות ומנהיגות צעירה בכל רחבי העיר ירושלים.</p>
        `;
      }

      // Render What is Council
      if (whatisTextContainer) {
        const whatisJson = data.aboutus?.whatis || '';
        whatisTextContainer.innerHTML = `
          <p>${whatisJson}</p>
          <p>לורם איפסום דולור סיט אמט, קונסקטורר אדיפיסינג אלית. מועצת הנוער העירונית היא הגוף הנבחר והמייצג הרשמי של כלל בני ובנות הנוער בעיר. המועצה פועלת לקדם את האינטרסים של הנוער, לתווך בין בני הנוער לבין מקבלי ההחלטות בעירייה ובמערכת החינוך, ולחזק את המעורבות הקהילתית והדמוקרטית של צעירים.</p>
        `;
      }

      // Render Crew
      if (crewGrid) {
        const crewList = data.aboutus?.crew || [];
        crewGrid.innerHTML = '';
        if (crewList.length === 0) {
          crewGrid.innerHTML = '<p>אין אנשי צוות להצגה כעת.</p>';
        } else {
          crewList.forEach(member => {
            const card = document.createElement('article');
            card.className = 'card';
            
            // Resolve picture path
            const imagePath = member.pic ? resolveContentPath(`images/${member.pic}`) : '';
            const img = document.createElement('img');
            img.src = imagePath;
            img.alt = member.name || 'חבר צוות';
            img.style.width = '100%';
            img.style.height = '240px';
            img.style.objectFit = 'cover';
            img.style.marginBottom = '14px';
            img.onerror = () => { img.style.display = 'none'; };

            const name = document.createElement('h3');
            name.textContent = member.name || '';
            name.style.margin = '0 0 6px 0';
            name.style.fontSize = '1.15rem';

            const role = document.createElement('p');
            role.textContent = member.rule || member.role || '';
            role.style.margin = '0';
            role.style.color = '#0022CC';
            role.style.fontWeight = '600';
            role.style.fontSize = '0.95rem';

            card.appendChild(img);
            card.appendChild(name);
            card.appendChild(role);
            crewGrid.appendChild(card);
          });
        }
      }
    } catch (error) {
      console.error('About page load failed:', error);
      if (aboutTextContainer) aboutTextContainer.innerHTML = '<p>שגיאה בטעינת המידע.</p>';
      if (whatisTextContainer) whatisTextContainer.innerHTML = '<p>שגיאה בטעינת המידע.</p>';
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
        init();
        setupMobileNav();
      }, 50);
    });
  } else {
    setTimeout(() => {
      init();
      setupMobileNav();
    }, 50);
  }
})();