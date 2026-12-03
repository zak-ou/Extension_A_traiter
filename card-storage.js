const cardKeyPrefix = "card:";
const capturePausedKey = "capturePaused";

function isWebLink(value) {
  if (!URL.canParse(value)) return false;
  const { protocol } = new URL(value);
  return protocol === "https:" || protocol === "http:";
}

function newCard({ title, type = "Autre", note = "", link = "" }) {
  return {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    status: "pending",
    title,
    type,
    note,
    link
  };
}

function writeCard(card) {
  return chrome.storage.local.set({ [cardKeyPrefix + card.id]: card });
}
