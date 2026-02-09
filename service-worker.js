const STORAGE_KEY = 'linksnap_settings';
const DEFAULT_SETTINGS = { includeDiffStats: true };

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'copy-link') return;
  try {
    await executeCopy();
  } catch (error) {
    console.error('[LinkSnap] Copy failed:', error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'copy-link-from-button') {
    executeCopy(sender.tab?.id)
      .then(() => sendResponse({ success: true }))
      .catch((error) => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (message.action === 'get-settings') {
    chrome.storage.sync.get(STORAGE_KEY).then((result) => {
      sendResponse(result[STORAGE_KEY] || DEFAULT_SETTINGS);
    });
    return true;
  }
});

async function executeCopy(targetTabId) {
  let resolvedTabId = targetTabId;
  if (!resolvedTabId) {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    resolvedTabId = tab?.id;
  }
  if (!resolvedTabId) throw new Error('No active tab');

  const result = await chrome.storage.sync.get(STORAGE_KEY);
  const settings = result[STORAGE_KEY] || DEFAULT_SETTINGS;

  await chrome.scripting.executeScript({
    target: { tabId: resolvedTabId },
    files: ['content.js'],
  });

  const response = await chrome.tabs.sendMessage(resolvedTabId, {
    action: 'execute-copy',
    includeDiffStats: settings.includeDiffStats ?? true,
  });

  if (!response?.success) {
    throw new Error(response?.error || 'Copy failed');
  }
}
