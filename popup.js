const STORAGE_KEY = 'linksnap_settings';
const DEFAULT_SETTINGS = { includeDiffStats: true };

const elements = {
  diffStatsToggle: document.getElementById('include-diff-stats'),
  shortcutKey: document.getElementById('shortcut-key'),
  changeShortcut: document.getElementById('change-shortcut'),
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
}
