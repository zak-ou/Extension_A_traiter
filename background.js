importScripts("card-storage.js");

const selectionMenuId = "save-selection";

async function saveSelectionCard({ title, note, link }) {
  const cleanNote = typeof note === "string" ? note.trim() : "";
  const cleanLink = typeof link === "string" ? link.trim() : "";
  if (!cleanNote || !isWebLink(cleanLink)) return false;

  const cleanTitle = typeof title === "string" ? title.trim() : "";
  await writeCard(newCard({
    title: cleanTitle || cleanLink,
    note: cleanNote,
    link: cleanLink
  }));
  return true;
}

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

  try {
    await saveSelectionCard({
      title: tab?.title,
      note: info.selectionText,
      link: info.frameUrl || info.pageUrl || tab?.url
    });
  } catch (error) {
    console.error("Impossible d’enregistrer le texte sélectionné.", error);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "save-selection") return;

  saveSelectionCard({
    title: message.title || sender.tab?.title,
    note: message.note,
    link: message.link || sender.frameUrl || sender.url || sender.tab?.url
  })
    .then(ok => sendResponse({ ok }))
    .catch(error => {
      console.error("Impossible d’enregistrer le texte sélectionné.", error);
      sendResponse({ ok: false });
    });

  return true;
});
