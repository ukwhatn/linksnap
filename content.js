(() => {
  if (window.__linksnap_registered) return;
  window.__linksnap_registered = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.action !== 'execute-copy') return;

    performCopy(message.includeDiffStats)
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({ success: false, error: error.message }));

    return true;
  });

  async function performCopy(includeDiffStats) {
    const url = location.href;
    const pageType = detectPageType(url);

    let plainText;
    let html;

    if (pageType === 'github-pr') {
      const data = extractGitHubPR(url, includeDiffStats);
      plainText = data.plainText;
      html = data.html;
    } else if (pageType === 'github-issue') {
      const data = extractGitHubIssue(url);
      plainText = data.plainText;
      html = data.html;
    } else {
      const title = document.title;
      plainText = title;
      html = `<a href="${escapeHtml(url)}">${escapeHtml(title)}</a>`;
    }

    await writeToClipboard(plainText, html);

    showToast(plainText);
    return { success: true, plainText, html };
  }

  function detectPageType(url) {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;

    const isGitHub =
      hostname === 'github.com' || hostname.endsWith('.github.com');

    if (!isGitHub) return 'generic';

    const path = urlObj.pathname;
    if (/\/pull\/\d+/.test(path)) return 'github-pr';
    if (/\/issues\/\d+/.test(path)) return 'github-issue';
    return 'generic';
  }

  function extractGitHubPR(url, includeDiffStats) {
    const urlObj = new URL(url);
    const prMatch = urlObj.pathname.match(/\/pull\/(\d+)/);
    const prNumber = prMatch ? prMatch[1] : '?';
    const baseUrlMatch = urlObj.pathname.match(/(.*\/pull\/\d+)/);
    const baseUrl = `${urlObj.origin}${baseUrlMatch[1]}`;

    const title = extractPRTitle();

    let diffStats = '';
    if (includeDiffStats) {
      diffStats = extractDiffStats();
    }

    const plainText = `#${prNumber} ${title}${diffStats}`;
    const html = `<a href="${escapeHtml(baseUrl)}">${escapeHtml(plainText)}</a>`;

    return { plainText, html };
  }

  function extractPRTitle() {
    // 新UI: span.markdown-title in h1
    const markdownTitle = document.querySelector('h1 span.markdown-title');
    if (markdownTitle?.textContent?.trim()) {
      return markdownTitle.textContent.trim();
    }

    // 新UI代替: bdi.markdown-title in h1
    const bdiTitle = document.querySelector('h1 bdi.markdown-title');
    if (bdiTitle?.textContent?.trim()) {
      return bdiTitle.textContent.trim();
    }

    // 旧UI
    const jsIssueTitle = document.querySelector('.js-issue-title');
    if (jsIssueTitle?.textContent?.trim()) {
      return jsIssueTitle.textContent.trim();
    }

    // フォールバック: document.title からパース
    const pageTitle = document.title;
    const titleMatch = pageTitle.match(/^(.+?)\s+by\s+.+?\s+·\s+Pull Request/);
    if (titleMatch) return titleMatch[1];

    const simpleTitleMatch = pageTitle.match(/^(.+?)\s+·\s+Pull Request/);
    if (simpleTitleMatch) return simpleTitleMatch[1];

    return pageTitle;
  }

  function extractDiffStats() {
    // 新UI: sr-only テキスト
    const srOnlySpans = document.querySelectorAll('span.sr-only');
    for (const span of srOnlySpans) {
      const match = span.textContent.match(
        /Lines changed:\s*(\d+)\s*additions?\s*&\s*(\d+)\s*deletions?/,
      );
      if (match) {
        return ` (+${match[1]} / -${match[2]})`;
      }
    }

    // 新UI: 個別の追加/削除 span
    const addSpan = document.querySelector('span.f6.text-bold.fgColor-success');
    const delSpan = document.querySelector('span.f6.text-bold.fgColor-danger');
    if (addSpan && delSpan) {
      const adds = addSpan.textContent.trim();
      const dels = delSpan.textContent.trim();
      return ` (${adds} / ${dels})`;
    }

    // 旧UI: #diffstat
    const diffstat = document.querySelector('#diffstat');
    if (diffstat) {
      const added = diffstat.querySelector('.color-fg-success');
      const removed = diffstat.querySelector('.color-fg-danger');
      if (added && removed) {
        return ` (${added.textContent.trim()} / ${removed.textContent.trim()})`;
      }
    }

    return '';
  }

  function extractGitHubIssue(url) {
    const urlObj = new URL(url);
    const issueMatch = urlObj.pathname.match(/\/issues\/(\d+)/);
    const issueNumber = issueMatch ? issueMatch[1] : '?';
    const baseUrlMatch = urlObj.pathname.match(/(.*\/issues\/\d+)/);
    const baseUrl = `${urlObj.origin}${baseUrlMatch[1]}`;

    const title = extractIssueTitle();

    const plainText = `#${issueNumber} ${title}`;
    const html = `<a href="${escapeHtml(baseUrl)}">${escapeHtml(plainText)}</a>`;

    return { plainText, html };
  }

  function extractIssueTitle() {
    // 新UI: bdi.markdown-title with data-testid
    const bdiTitle = document.querySelector(
      'bdi.markdown-title[data-testid="issue-title"]',
    );
    if (bdiTitle?.textContent?.trim()) {
      return bdiTitle.textContent.trim();
    }

    // 新UI代替: span.markdown-title in h1
    const markdownTitle = document.querySelector('h1 span.markdown-title');
    if (markdownTitle?.textContent?.trim()) {
      return markdownTitle.textContent.trim();
    }

    // 旧UI
    const jsIssueTitle = document.querySelector('.js-issue-title');
    if (jsIssueTitle?.textContent?.trim()) {
      return jsIssueTitle.textContent.trim();
    }

    // フォールバック
    const pageTitle = document.title;
    const titleMatch = pageTitle.match(/^(.+?)\s+·\s+Issue/);
    if (titleMatch) return titleMatch[1];

    return pageTitle;
  }

  async function writeToClipboard(plainText, html) {
    try {
      const clipboardItem = new ClipboardItem({
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      });
      await navigator.clipboard.write([clipboardItem]);
    } catch {
      // フォールバック: リッチテキストをDOM経由でコピー
      const selection = window.getSelection();
      if (!selection) throw new Error('Clipboard API unavailable');

      const savedRanges = [];
      for (let i = 0; i < selection.rangeCount; i++) {
        savedRanges.push(selection.getRangeAt(i).cloneRange());
      }

      const container = document.createElement('div');
      container.innerHTML = html;
      container.style.position = 'fixed';
      container.style.left = '-9999px';
      container.style.opacity = '0';
      document.body.appendChild(container);

      let ok = false;
      try {
        const range = document.createRange();
        range.selectNodeContents(container);
        selection.removeAllRanges();
        selection.addRange(range);
        ok = document.execCommand('copy');
      } finally {
        selection.removeAllRanges();
        for (const r of savedRanges) {
          selection.addRange(r);
        }
        container.remove();
      }

      if (!ok) throw new Error('execCommand copy failed');
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function showToast(text) {
    const existing = document.getElementById('linksnap-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'linksnap-toast';
    toast.textContent = `Copied: ${text}`;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      padding: '8px 16px',
      background: '#238636',
      color: '#ffffff',
      borderRadius: '8px',
      fontSize: '13px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      zIndex: '2147483647',
      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      maxWidth: '80vw',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      opacity: '0',
      transition: 'opacity 0.3s',
    });
    document.body.appendChild(toast);

    // フェードイン
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  }
})();
