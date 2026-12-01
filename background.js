importScripts("card-storage.js");

const selectionMenuId = "save-selection";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: selectionMenuId,
    title: "Ajouter à « À traiter »",
    contexts: ["selection"],
    documentUrlPatterns: ["http://*/*", "https://*/*"]
  }, () => {
    if (chrome.runtime.lastError) {
      console.error("Impossible de créer le menu de capture.", chrome.runtime.lastError.message);
    }
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== selectionMenuId) return;

  const note = info.selectionText?.trim();
  const link = info.frameUrl || info.pageUrl || tab?.url || "";
  if (!note || !isWebLink(link)) return;

  try {
    await writeCard(newCard({
      title: tab?.title?.trim() || link,
      note,
      link
    }));
  } catch (error) {
    console.error("Impossible d’enregistrer le texte sélectionné.", error);
  }
});
