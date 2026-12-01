const form = document.querySelector("form");
const titleInput = document.querySelector("#title");
const linkInput = document.querySelector("#link");
const saveButton = form.querySelector('button[type="submit"]');
const feedback = document.querySelector(".feedback");
const viewButtons = document.querySelectorAll("[data-view]");
const emptyMessage = document.querySelector(".empty");
const cardList = document.querySelector(".cards");
const cardKeyPrefix = "card:";
const cards = new Map();
let activeView = "pending";
let listMessage = "Chargement des fiches…";

const emptyMessages = {
  pending: "Aucune fiche à traiter.",
  done: "Aucune fiche traitée."
};

for (const button of viewButtons) {
  button.addEventListener("click", () => showView(button.dataset.view));
}

function showView(view) {
  activeView = view;
  for (const button of viewButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.view === view));
  }
  renderCards();
}

function renderCards() {
  const visibleCards = [...cards.values()]
    .filter(card => card.status === activeView)
    .sort((first, second) => second.createdAt - first.createdAt);

  cardList.replaceChildren(...visibleCards.map(createCardElement));
  cardList.hidden = visibleCards.length === 0;
  emptyMessage.textContent = cardList.hidden ? listMessage || emptyMessages[activeView] : "";
  emptyMessage.hidden = !cardList.hidden;
}

function createCardElement(card) {
  const item = document.createElement("li");
  const title = document.createElement("h3");
  title.textContent = card.title;
  const type = document.createElement("p");
  type.textContent = card.type;
  item.append(title, type);

  if (card.note) {
    const note = document.createElement("p");
    note.className = "card-note";
    note.textContent = card.note;
    item.append(note);
  }

  if (card.link && isWebLink(card.link)) {
    const link = document.createElement("a");
    link.href = card.link;
    link.textContent = card.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    item.append(link);
  }
  return item;
}

function isWebLink(value) {
  const url = URL.canParse(value) && new URL(value);
  return url.protocol === "https:" || url.protocol === "http:";
}

async function loadCards() {
  try {
    const entries = await chrome.storage.local.get(null);
    for (const [key, card] of Object.entries(entries)) {
      if (key.startsWith(cardKeyPrefix)) cards.set(card.id, card);
    }
    listMessage = "";
    saveButton.disabled = false;
  } catch {
    listMessage = "Impossible de charger les fiches. Rouvre le popup pour réessayer.";
  }
  renderCards();
}

form.addEventListener("input", () => {
  titleInput.setCustomValidity("");
  linkInput.setCustomValidity("");
  feedback.textContent = "";
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (saveButton.disabled) return;

  const fields = new FormData(form);
  const title = fields.get("title").trim();
  const link = fields.get("link").trim();
  if (!title) {
    titleInput.setCustomValidity("Saisis un titre.");
    titleInput.reportValidity();
    return;
  }
  if (link && !isWebLink(link)) {
    linkInput.setCustomValidity("Saisis un lien qui commence par https:// ou http://.");
    linkInput.reportValidity();
    return;
  }

  const card = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    status: "pending",
    title,
    type: fields.get("type"),
    note: fields.get("note").trim(),
    link
  };

  saveButton.disabled = true;
  try {
    await chrome.storage.local.set({ [cardKeyPrefix + card.id]: card });
    cards.set(card.id, card);
    form.reset();
    showView("pending");
    feedback.textContent = "Fiche enregistrée.";
  } catch {
    feedback.textContent = "Impossible d’enregistrer la fiche. Réessaie.";
  } finally {
    saveButton.disabled = false;
  }
});

loadCards();
