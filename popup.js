const STORAGE_KEY = 'linksnap_settings';
const DEFAULT_SETTINGS = { includeDiffStats: true };

const elements = {
  diffStatsToggle: document.getElementById('include-diff-stats'),
  shortcutKey: document.getElementById('shortcut-key'),
  changeShortcut: document.getElementById('change-shortcut'),
  copyBtn: document.getElementById('copy-btn'),
};

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadShortcut();
  setupEventListeners();
});

async function loadSettings() {
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  const settings = result[STORAGE_KEY] || DEFAULT_SETTINGS;
  elements.diffStatsToggle.checked = settings.includeDiffStats ?? true;
}

async function loadShortcut() {
  const commands = await chrome.commands.getAll();
  const copyCommand = commands.find((cmd) => cmd.name === 'copy-link');
  if (copyCommand?.shortcut) {
    elements.shortcutKey.textContent = copyCommand.shortcut;
  } else {
    elements.shortcutKey.textContent = '未設定';
    elements.shortcutKey.style.color = 'var(--color-text-tertiary)';
  }
}

function setupEventListeners() {
  elements.diffStatsToggle.addEventListener('change', async () => {
    const settings = {
      includeDiffStats: elements.diffStatsToggle.checked,
    };
    await chrome.storage.sync.set({ [STORAGE_KEY]: settings });
  });

  elements.changeShortcut.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  elements.copyBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab?.id) return;

    const result = await chrome.storage.sync.get(STORAGE_KEY);
    const settings = result[STORAGE_KEY] || DEFAULT_SETTINGS;

    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js'],
      });

      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'execute-copy',
        includeDiffStats: settings.includeDiffStats ?? true,
      });

      if (response?.success) {
        showCopySuccess();
      }
    } catch (error) {
      console.error('[LinkSnap] Copy failed:', error);
    }
  });
}

function showCopySuccess() {
  elements.copyBtn.classList.add('copy-btn--success');
  const label = elements.copyBtn.querySelector('.copy-btn-label');
  const originalText = label.textContent;
  label.textContent = 'Copied!';

  setTimeout(() => {
    elements.copyBtn.classList.remove('copy-btn--success');
    label.textContent = originalText;
  }, 1500);
}
