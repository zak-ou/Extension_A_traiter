const form = document.querySelector("main form");
const titleInput = document.querySelector("#title");
const linkInput = document.querySelector("#link");
const captureButton = document.querySelector("#capture-page");
const saveButton = form.querySelector('button[type="submit"]');
const formTitle = document.querySelector("#form-title");
const cancelEditButton = document.querySelector("#cancel-edit");
const deleteDialog = document.querySelector("#delete-dialog");
const deleteMessage = document.querySelector("#delete-message");
const feedback = document.querySelector(".feedback");
const viewButtons = document.querySelectorAll("[data-view]");
const searchInput = document.querySelector("#search");
const typeFilter = document.querySelector("#type-filter");
const emptyMessage = document.querySelector(".empty");
const cardList = document.querySelector(".cards");
const cards = new Map();
let activeView = "pending";
let listMessage = "Chargement des fiches…";
let editingId = null;
let deletingId = null;

const emptyMessages = {
  pending: "Aucune fiche à traiter.",
  done: "Aucune fiche traitée."
};

for (const button of viewButtons) {
  button.addEventListener("click", () => showView(button.dataset.view));
}
searchInput.addEventListener("input", renderCards);
typeFilter.addEventListener("change", renderCards);

function showView(view) {
  activeView = view;
  for (const button of viewButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.view === view));
  }
  renderCards();
}

function normalizeSearch(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function renderCards() {
  const query = normalizeSearch(searchInput.value.trim());
  const type = typeFilter.value;
  const visibleCards = [...cards.values()]
    .filter(card => card.status === activeView)
    .filter(card => !type || card.type === type)
    .filter(card => !query || [card.title, card.note, card.link]
      .some(value => normalizeSearch(value).includes(query)))
    .sort((first, second) => second.createdAt - first.createdAt);

  cardList.replaceChildren(...visibleCards.map(createCardElement));
  cardList.hidden = visibleCards.length === 0;
  const noCards = query || type ? "Aucune fiche ne correspond aux filtres." : emptyMessages[activeView];
  emptyMessage.textContent = cardList.hidden ? listMessage || noCards : "";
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

  const actions = document.createElement("div");
  actions.className = "card-actions";
  const nextStatus = card.status === "pending" ? "done" : "pending";
  actions.append(
    createAction("Modifier", () => startEdit(card)),
    createAction(nextStatus === "done" ? "Marquer comme traitée" : "Remettre à traiter",
      () => moveCard(card, nextStatus)),
    createAction("Supprimer", () => confirmDeletion(card))
  );
  item.append(actions);
  return item;
}

function createAction(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", () => {
    if (!saveButton.disabled) return action();
  });
  return button;
}

function clearValidation() {
  titleInput.setCustomValidity("");
  linkInput.setCustomValidity("");
  feedback.textContent = "";
}

function startEdit(card) {
  if (editingId === card.id) {
    titleInput.focus();
    return;
  }
  editingId = card.id;
  formTitle.textContent = "Modifier la fiche";
  captureButton.hidden = true;
  cancelEditButton.hidden = false;
  for (const field of ["title", "type", "note", "link"]) {
    form.elements.namedItem(field).value = card[field];
  }
  clearValidation();
  titleInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  clearValidation();
  formTitle.textContent = "Nouvelle fiche";
  captureButton.hidden = false;
  cancelEditButton.hidden = true;
}

async function saveCard(card) {
  await writeCard(card);
  cards.set(card.id, card);
}

async function runMutation(action, errorMessage) {
  saveButton.disabled = true;
  cancelEditButton.disabled = true;
  try {
    await action();
  } catch {
    feedback.textContent = errorMessage;
  } finally {
    saveButton.disabled = false;
    cancelEditButton.disabled = false;
  }
}

function focusActiveView() {
  document.querySelector('[data-view][aria-pressed="true"]').focus();
}

function moveCard(card, status) {
  return runMutation(async () => {
    await saveCard({ ...card, status });
    renderCards();
    focusActiveView();
    feedback.textContent = status === "done" ? "Fiche marquée comme traitée." : "Fiche remise dans À traiter.";
  }, "Impossible de déplacer la fiche. Réessaie.");
}

function confirmDeletion(card) {
  deletingId = card.id;
  deleteMessage.textContent = `La fiche « ${card.title} » sera supprimée définitivement.`;
  deleteDialog.returnValue = "";
  deleteDialog.showModal();
}

deleteDialog.addEventListener("close", () => {
  const id = deletingId;
  deletingId = null;
  if (!id || deleteDialog.returnValue !== "delete" || saveButton.disabled) return;

  return runMutation(async () => {
    await chrome.storage.local.remove(cardKeyPrefix + id);
    cards.delete(id);
    if (editingId === id) resetForm();
    renderCards();
    focusActiveView();
    feedback.textContent = "Fiche supprimée.";
  }, "Impossible de supprimer la fiche. Réessaie.");
});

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

form.addEventListener("input", clearValidation);
captureButton.addEventListener("click", async () => {
  captureButton.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (editingId !== null) return;
    if (!isWebLink(tab?.url)) {
      feedback.textContent = "Ouvre une page Web en HTTP ou HTTPS pour la capturer.";
      return;
    }

    titleInput.value = tab.title?.trim() || tab.url;
    linkInput.value = tab.url;
    clearValidation();
    titleInput.focus();
  } catch {
    feedback.textContent = "Impossible de capturer la page. Réessaie.";
  } finally {
    captureButton.disabled = false;
  }
});
cancelEditButton.addEventListener("click", () => {
  resetForm();
  titleInput.focus();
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

  const existingCard = cards.get(editingId);
  const details = {
    title,
    type: fields.get("type"),
    note: fields.get("note").trim(),
    link
  };
  const card = existingCard ? { ...existingCard, ...details } : newCard(details);

  await runMutation(async () => {
    await saveCard(card);
    resetForm();
    showView(card.status);
    feedback.textContent = existingCard ? "Modifications enregistrées." : "Fiche enregistrée.";
  }, "Impossible d’enregistrer la fiche. Réessaie.");
});

loadCards();
