chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['editor.js'] });
  } catch {
    // páginas internas de Chrome: no se puede
  }
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.tipo === 'captura') {
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' }).then((url) => {
      chrome.downloads.download({ url, filename: `pagina-editada-${Date.now()}.png` });
      reply(true);
    });
    return true;
  }
});
