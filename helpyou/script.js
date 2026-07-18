const helpyouApp = (() => {
  const scriptPath = document.currentScript?.src || '';
  const basePath = scriptPath.replace(/script\.js(?:\?.*)?$/, '');
  const rootUrl = new URL('..', basePath).href;

  const resolvePath = (relativePath) => new URL(relativePath, rootUrl).href;

  async function fetchInfoJson() {
    const response = await fetch(resolvePath('info.json'));
    if (!response.ok) throw new Error('Unable to load info.json');
    return response.json();
  }

  async function init() {
    const hamalContainer = document.getElementById('hamalText');
    const volunteerContainer = document.getElementById('volunteerText');
    const coursesContainer = document.getElementById('coursesText');

    try {
      const data = await fetchInfoJson();
      const help = data.helpyou || {};

      if (hamalContainer) {
        const text = help.hamal ? `<p>${help.hamal}</p>` : '<p>חמ"ל מועצת התלמידים והנוער של ירושלים עומד לשירותכם ברשת. החמ"ל מתפקד כמרכז סיוע ומרכז מידע עירוני לתלמידים ובני נוער הזקוקים לתמיכה, סיוע בלימודים או הכוון לגורמי טיפול בקהילה בעת שגרה וחירום.</p>';
        hamalContainer.innerHTML = text;
      }

      if (volunteerContainer) {
        const text = help.volunteer ? `<p>${help.volunteer}</p>` : '<p>כאן תוכלו למצוא מידע עדכני על מגוון התנדבויות ומעורבות חברתית של נוער בירושלים. המועצה פועלת לחבר אתכם לגופים מובילים בעיר וללוות אתכם בתהליך ההתנדבות שלכם למען הקהילה.</p>';
        volunteerContainer.innerHTML = text;
      }

      if (coursesContainer) {
        const text = help.courses ? `<p>${help.courses}</p>` : '<p>מחפשים לפתח מיומנויות חדשות ולהוביל שינוי? מועצת הנוער מציעה מגוון קורסים, סדנאות והכשרות מקצועיות בתחומי מנהיגות, יזמות חברתית, דוברות והסברה, עריכת תוכן דיגיטלי ועוד.</p>';
        coursesContainer.innerHTML = text;
      }

    } catch (error) {
      console.error('Failed to load helpyou data:', error);
      if (hamalContainer) hamalContainer.innerHTML = '<p>שגיאה בטעינת המידע.</p>';
      if (volunteerContainer) volunteerContainer.innerHTML = '<p>שגיאה בטעינת המידע.</p>';
      if (coursesContainer) coursesContainer.innerHTML = '<p>שגיאה בטעינת המידע.</p>';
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
