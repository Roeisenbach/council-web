const rightsApp = (() => {
  const scriptPath = document.currentScript?.src || '';
  const basePath = scriptPath.replace(/script\.js(?:\?.*)?$/, '');
  const rootUrl = new URL('..', basePath).href;

  const resolvePath = (relativePath) => new URL(relativePath, rootUrl).href;

  async function fetchInfoJson() {
    const response = await fetch(resolvePath('info.json'));
    if (!response.ok) throw new Error('Unable to load info.json');
    return response.json();
  }

  function setupAccordionInteractions() {
    const accordion = document.getElementById('rightsAccordion');
    if (!accordion) return;

    accordion.addEventListener('click', (e) => {
      const header = e.target.closest('.accordion-header');
      if (!header) return;

      const item = header.parentElement;
      const isActive = item.classList.contains('active');

      // Close all items
      accordion.querySelectorAll('.accordion-item').forEach(i => {
        i.classList.remove('active');
      });

      // Toggle clicked item
      if (!isActive) {
        item.classList.add('active');
      }
    });
  }

  async function loadRightsData() {
    const accordionContainer = document.getElementById('rightsAccordion');
    if (!accordionContainer) return;

    try {
      const data = await fetchInfoJson();
      let rightsList = Array.isArray(data.rights) ? data.rights : [];

      // If info.json rights is empty or limited, supplement it with structured default items for a premium look
      if (rightsList.length === 0 || (rightsList.length === 1 && rightsList[0].details.length <= 1)) {
        rightsList = [
          {
            category: "לימודים ומבחנים",
            details: [
              {
                title: "לוח מבחנים ותדירות",
                info: data.rights[0]?.details[0]?.info || "אין לקבוע יותר משלושה מבחנים בשבוע לימודים אחד. הודעה על לוח המבחנים תינתן לפחות שבועיים מראש."
              },
              {
                title: "מבחני מועד ב׳ ושיפור ציון",
                info: "תלמיד שנעדר ממבחן מסיבה מוצדקת (מחלה, אבל, פעילות מועצה/תנועת נוער) זכאי למבחן מועד ב׳ בתנאים זהים למועד א׳."
              },
              {
                title: "החזרת מבחנים וערעורים",
                info: "חובה להחזיר מבחנים בדוקים תוך 14 ימי עבודה. זכותו של התלמיד לערער על הציון בכתב תוך שבוע מקבלת המבחן."
              }
            ]
          },
          {
            category: "משמעת וענישה",
            details: [
              {
                title: "ענישה גופנית והשפלה",
                info: "חל איסור מוחלט על ענישה גופנית, מילולית משפילה או פגיעה בכבוד התלמיד. ענישה קבוצתית אסורה בהחלט במערכת החינוך."
              },
              {
                title: "השעיית תלמידים והליכים",
                info: "השעיית תלמיד מבית הספר יכולה להתבצע רק לאחר שימוע מסודר ותוך יידוע ההורים. השעיה מעל 3 ימים מצריכה אישור פיקוח."
              }
            ]
          },
          {
            category: "חופש ביטוי והשתתפות",
            details: [
              {
                title: "הקמת מועצת תלמידים",
                info: "זכותו של כל בית ספר להקים מועצת תלמידים נבחרת ודמוקרטית. ההנהלה מחויבת לספק למועצה מקום התכנסות ולשמוע את עמדתה."
              },
              {
                title: "חופש הביטוי והבעת דעה",
                info: "לכל תלמיד הזכות להביע את דעתו בעל פה או בכתב (לרבות עיתון בית ספר) כל עוד הדבר נעשה בצורה מכבדת וללא פגיעה בזולת."
              }
            ]
          }
        ];
      }

      accordionContainer.innerHTML = '';
      rightsList.forEach((cat, catIdx) => {
        const item = document.createElement('div');
        item.className = 'accordion-item';
        // Open the first item by default
        if (catIdx === 0) {
          item.className += ' active';
        }

        const header = document.createElement('div');
        header.className = 'accordion-header';
        header.textContent = cat.category;
        item.appendChild(header);

        const content = document.createElement('div');
        content.className = 'accordion-content';

        if (Array.isArray(cat.details)) {
          cat.details.forEach(detail => {
            const detailBox = document.createElement('div');
            detailBox.style.marginBottom = '18px';
            detailBox.style.borderBottom = '1px solid rgba(0, 34, 204, 0.08)';
            detailBox.style.paddingBottom = '14px';

            const title = document.createElement('h3');
            title.textContent = detail.title;
            title.style.margin = '0 0 6px 0';
            title.style.fontSize = '1.05rem';
            title.style.color = '#0022CC';

            const info = document.createElement('p');
            info.textContent = detail.info;
            info.style.margin = '0';
            info.style.fontSize = '0.94rem';
            info.style.color = '#333333';

            detailBox.appendChild(title);
            detailBox.appendChild(info);
            content.appendChild(detailBox);
          });
        } else {
          content.innerHTML = '<p>אין מידע זמין בקטגוריה זו.</p>';
        }

        item.appendChild(content);
        accordionContainer.appendChild(item);
      });

      setupAccordionInteractions();

    } catch (error) {
      console.error('Failed to load rights data:', error);
      accordionContainer.innerHTML = '<p>שגיאה בטעינת הזכויות.</p>';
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
        loadRightsData();
        setupMobileNav();
      }, 50);
    });
  } else {
    setTimeout(() => {
      loadRightsData();
      setupMobileNav();
    }, 50);
  }
})();
