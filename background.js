chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab.url) return;

  const { savedData } = await chrome.storage.local.get("savedData");
  if (!savedData || !savedData.url) return;
  if (!tab.url.startsWith(savedData.url)) return;

  if (savedData.css) {
    await chrome.scripting.insertCSS({
      target: { tabId },
      css: savedData.css
    });
  }

  if (savedData.html) {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (html) => {
        document.body.innerHTML += html;
      },
      args: [savedData.html]
    });
  }

  if (savedData.js) {
    try {
      await chrome.userScripts.execute({
        target: { tabId },
        js: [{ code: savedData.js }]
      });
    } catch (err) {
      console.error("[Client Side Studio] Failed to execute the javascript:", err);
    }
  }
});