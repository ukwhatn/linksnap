(() => {
  const BUTTON_ID = 'linksnap-copy-btn';
  let lastUrl = location.href;

  init();

  function init() {
    tryInjectButton();
    setupNavigationObserver();
  }

  function getPageType() {
    const path = location.pathname;
    if (/\/pull\/\d+/.test(path)) return 'pr';
    if (/\/issues\/\d+/.test(path)) return 'issue';
    return null;
  }

  function tryInjectButton() {
    const pageType = getPageType();
    if (!pageType) return;

    const existing = document.getElementById(BUTTON_ID);
    if (existing) existing.remove();

    const selector = getTargetSelector(pageType);
    if (!selector) return;

    waitForElement(selector, (titleElement) => {
      injectButton(titleElement);
    });
  }

  function getTargetSelector(pageType) {
    if (pageType === 'pr') {
      return 'h1 span.markdown-title, h1 bdi.markdown-title, .js-issue-title';
    }
    if (pageType === 'issue') {
      return 'bdi.markdown-title[data-testid="issue-title"], h1 span.markdown-title, .js-issue-title';
    }
    return null;
  }

  function waitForElement(selector, callback, maxAttempts = 20) {
    let attempts = 0;
    const check = () => {
      attempts++;
      const element = document.querySelector(selector);
      if (element) {
        callback(element);
      } else if (attempts < maxAttempts) {
        setTimeout(check, 500);
      }
    };
    check();
  }

  function injectButton(titleElement) {
    const h1 = titleElement.closest('h1');
    if (!h1) return;

    if (document.getElementById(BUTTON_ID)) return;

    const button = document.createElement('button');
    button.id = BUTTON_ID;
    button.className = 'linksnap-copy-btn';
    button.type = 'button';
    button.setAttribute('aria-label', 'リンクをコピー');
    button.title = 'リンクをコピー';

    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" class="linksnap-icon linksnap-icon-copy">
        <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"/>
        <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"/>
      </svg>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" class="linksnap-icon linksnap-icon-check">
        <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"/>
      </svg>
    `;

    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const copyIcon = button.querySelector('.linksnap-icon-copy');
      const checkIcon = button.querySelector('.linksnap-icon-check');

      chrome.runtime.sendMessage(
        { action: 'copy-link-from-button' },
        (response) => {
          if (chrome.runtime.lastError) {
            console.error('[LinkSnap]', chrome.runtime.lastError.message);
            return;
          }
          if (response?.success) {
            copyIcon.style.display = 'none';
            checkIcon.style.display = 'inline-block';
            button.classList.add('linksnap-copy-btn--success');

            setTimeout(() => {
              copyIcon.style.display = '';
              checkIcon.style.display = '';
              button.classList.remove('linksnap-copy-btn--success');
            }, 2000);
          } else {
            console.error('[LinkSnap] Copy failed:', response?.error);
          }
        },
      );
    });

    // PR番号 or Issue番号 span の後ろに配置
    const numberSpan = h1.querySelector(
      'span.fgColor-muted, span[class*="issueNumberText"]',
    );
    if (numberSpan) {
      numberSpan.after(button);
    } else {
      h1.appendChild(button);
    }
  }

  function setupNavigationObserver() {
    document.addEventListener('turbo:load', handleNavigation);
    document.addEventListener('turbo:render', handleNavigation);
    window.addEventListener('popstate', handleNavigation);

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(handleNavigation, 100);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: false,
    });
  }

  function handleNavigation() {
    lastUrl = location.href;
    const existing = document.getElementById(BUTTON_ID);
    if (existing) existing.remove();
    tryInjectButton();
  }
})();
