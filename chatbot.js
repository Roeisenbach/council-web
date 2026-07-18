const chatbotApp = (() => {
  const scriptPath = document.currentScript?.src || '';
  const rootUrl = scriptPath.replace(/chatbot\.js(?:\?.*)?$/, '');
  const resolvePath = (relativePath) => new URL(relativePath, rootUrl).href;

  let infoData = null;

  async function fetchInfoJson() {
    try {
      const response = await fetch(resolvePath('info.json'));
      if (!response.ok) throw new Error('Unable to load info.json');
      infoData = await response.json();
    } catch (error) {
      console.error('Chatbot failed to load info.json:', error);
    }
  }

  function injectWidget() {
    // Create container
    const container = document.createElement('div');
    container.className = 'chatbot-widget-container';
    container.id = 'chatbotWidget';

    // Create Button
    const button = document.createElement('button');
    button.className = 'chatbot-button';
    button.ariaLabel = 'פתח צ׳אט תמיכה';
    button.innerHTML = `
      <svg viewBox="0 0 24 24">
        <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z"/>
      </svg>
    `;

    // Create Panel
    const panel = document.createElement('div');
    panel.className = 'chatbot-panel';
    panel.innerHTML = `
      <div class="chatbot-header">
        <div class="chatbot-header-info">
          <h3 class="chatbot-header-title">עוזר וירטואלי</h3>
          <span class="chatbot-header-status">מועצת הנוער ירושלים</span>
        </div>
        <button class="chatbot-close-btn" aria-label="סגור צ׳אט">&times;</button>
      </div>
      <div class="chatbot-body" id="chatbotBody">
        <div class="chatbot-msg bot">שלום! אני העוזר הווירטואלי של מועצת התלמידים והנוער של ירושלים. במה אוכל לעזור לך היום?</div>
        <div class="chatbot-quick-options" id="chatbotOptions">
          <button class="chatbot-opt-btn" data-action="about">מי אנחנו?</button>
          <button class="chatbot-opt-btn" data-action="rights">זכויות תלמידים</button>
          <button class="chatbot-opt-btn" data-action="helpyou">חמ"ל והתנדבות</button>
          <button class="chatbot-opt-btn" data-action="contact">צור קשר</button>
        </div>
        <div class="chatbot-typing" id="chatbotTyping">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
      <div class="chatbot-footer">
        <input type="text" class="chatbot-input" id="chatbotInput" placeholder="הקלד/י שאלה כאן..." aria-label="הודעה לצ׳אט בוט">
        <button class="chatbot-send-btn" id="chatbotSend">שלח</button>
      </div>
    `;

    container.appendChild(button);
    container.appendChild(panel);
    document.body.appendChild(container);

    // Event Handlers
    button.addEventListener('click', () => {
      panel.classList.toggle('active');
      if (panel.classList.contains('active')) {
        document.getElementById('chatbotInput').focus();
      }
    });

    panel.querySelector('.chatbot-close-btn').addEventListener('click', () => {
      panel.classList.remove('active');
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('active')) {
        panel.classList.remove('active');
      }
    });

    setupChatLogic();
  }

  function appendMessage(text, isUser = false) {
    const body = document.getElementById('chatbotBody');
    const typing = document.getElementById('chatbotTyping');
    
    const msg = document.createElement('div');
    msg.className = `chatbot-msg ${isUser ? 'user' : 'bot'}`;
    msg.textContent = text;
    
    body.insertBefore(msg, typing);
    body.scrollTop = body.scrollHeight;
  }

  function showTyping(show = true) {
    const typing = document.getElementById('chatbotTyping');
    if (typing) {
      typing.style.display = show ? 'flex' : 'none';
      const body = document.getElementById('chatbotBody');
      body.scrollTop = body.scrollHeight;
    }
  }

  function setupChatLogic() {
    const input = document.getElementById('chatbotInput');
    const sendBtn = document.getElementById('chatbotSend');
    const optionsContainer = document.getElementById('chatbotOptions');

    // Handle Quick Options
    optionsContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.chatbot-opt-btn');
      if (!btn) return;
      
      const action = btn.dataset.action;
      const text = btn.textContent;
      
      appendMessage(text, true);
      handleResponse(action);
    });

    // Handle input send
    const handleSend = () => {
      const text = input.value.trim();
      if (!text) return;
      
      appendMessage(text, true);
      input.value = '';
      
      showTyping(true);
      setTimeout(() => {
        showTyping(false);
        processFreeText(text);
      }, 750);
    };

    sendBtn.addEventListener('click', handleSend);
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        handleSend();
      }
    });
  }

  function handleResponse(action) {
    showTyping(true);
    setTimeout(() => {
      showTyping(false);
      let reply = '';
      
      if (!infoData) {
        reply = 'מצטער, יש לי קושי בחיבור לנתוני המועצה כרגע. אנא נסה שוב מאוחר יותר.';
        appendMessage(reply);
        return;
      }

      switch (action) {
        case 'about':
          const about = infoData.aboutus?.about || 'אנחנו פועלים למען בני הנוער בירושלים.';
          const whatis = infoData.aboutus?.whatis || '';
          reply = `מי אנחנו: ${about}\n\nמה זה מועצה: ${whatis}`;
          break;
        case 'rights':
          if (infoData.rights && infoData.rights.length > 0) {
            const categories = infoData.rights.map(r => r.category).join(', ');
            reply = `מועצת התלמידים דואגת לזכויותיכם! יש לנו מידע על זכויות בנושאים הבאים: ${categories}. תוכל/י לשאול אותי ישירות (לדוגמה: "זכויות מבחנים") או להיכנס לדף זכויות התלמידים שלנו.`;
          } else {
            reply = 'תוכל/י לקרוא על זכויות התלמידים בדף המוקדש לכך באתר.';
          }
          break;
        case 'helpyou':
          const hamal = infoData.helpyou?.hamal || 'חמ"ל הנוער נותן מענה בעת חירום.';
          const volunteer = infoData.helpyou?.volunteer || 'המועצה מקדמת מגוון התנדבויות עירוניות.';
          reply = `חמ"ל: ${hamal}\n\nהתנדבויות: ${volunteer}`;
          break;
        case 'contact':
          const whatsapp = infoData.contact?.info?.whatsapp || '050-318-8704';
          const instagram = infoData.contact?.info?.instagram || '@teen.jlm';
          reply = `נשמח לשמוע מכם!
💬 וואטסאפ: ${whatsapp}
📱 אינסטגרם: ${instagram}
📧 מייל: teen.jerusalem@gmail.com`;
          break;
        default:
          reply = 'כיצד אוכל לסייע לך?';
      }
      appendMessage(reply);
    }, 750);
  }

  function processFreeText(text) {
    const t = text.toLowerCase();
    let reply = '';

    if (!infoData) {
      reply = 'מצטער, לא הצלחתי לטעון את נתוני המועצה. נסה שוב מאוחר יותר.';
      appendMessage(reply);
      return;
    }

    if (t.includes('שלום') || t.includes('היי') || t.includes('הלו') || t.includes('אהלן')) {
      reply = 'שלום! נעים מאוד. במה אוכל לעזור לך בנוגע למועצת התלמידים והנוער?';
    } else if (t.includes('זכות') || t.includes('זכויות') || t.includes('מבחן') || t.includes('לוח מבחנים') || t.includes('לימודים')) {
      if (infoData.rights && infoData.rights.length > 0) {
        const cat = infoData.rights[0];
        const detail = cat.details && cat.details[0] ? `${cat.details[0].title}: ${cat.details[0].info}` : '';
        reply = `לגבי זכויות תלמידים, בנושא ${cat.category} למשל: ${detail}. למידע מפורט, גש/י לדף "זכויות תלמידים" בתפריט הראשי.`;
      } else {
        reply = 'זכויות התלמידים מוגנות בחוק! מידע מלא מפורט בדף זכויות התלמידים שלנו.';
      }
    } else if (t.includes('קשר') || t.includes('צור קשר') || t.includes('whatsapp') || t.includes('וואטסאפ') || t.includes('אינסטגרם') || t.includes('instagram') || t.includes('מייל') || t.includes('טלפון')) {
      const whatsapp = infoData.contact?.info?.whatsapp || '050-318-8704';
      const instagram = infoData.contact?.info?.instagram || '@teen.jlm';
      reply = `דרכי יצירת הקשר איתנו:
💬 וואטסאפ: ${whatsapp}
📱 אינסטגרם: ${instagram}
📧 מייל: teen.jerusalem@gmail.com`;
    } else if (t.includes('חמל') || t.includes('חמ"ל') || t.includes('התנדבות') || t.includes('קורס') || t.includes('להתנדב') || t.includes('קורסים')) {
      const hamal = infoData.helpyou?.hamal || 'חמ"ל הנוער פעיל בשבילכם.';
      const volunteer = infoData.helpyou?.volunteer || 'ישנם מגוון מקומות התנדבות בעיר.';
      reply = `חמ"ל: ${hamal}\n\nהתנדבות: ${volunteer}. פרטים מלאים בדף חמ"ל והתנדבויות.`;
    } else if (t.includes('מי אתם') || t.includes('מי אנחנו') || t.includes('אודות') || t.includes('צוות') || t.includes('יו"ר') || t.includes('יושב ראש')) {
      const crewStr = infoData.aboutus?.crew && infoData.aboutus.crew.length > 0
        ? `יו"ר המועצה הנוכחי הוא: ${infoData.aboutus.crew[0].name}.`
        : '';
      const about = infoData.aboutus?.about || 'אנחנו מייצגים את הנוער הירושלמי.';
      reply = `${about}\n\n${crewStr}`;
    } else {
      reply = 'לא מצאתי תשובה מדויקת לשאלתך. אנא בחר/י מאפשרויות הניווט המהירות או פנה/י אלינו ישירות דרך דף "צור קשר".';
    }

    appendMessage(reply);
  }

  // Initialize
  async function init() {
    await fetchInfoJson();
    injectWidget();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
