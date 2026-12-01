const viewButtons = document.querySelectorAll("[data-view]");
const emptyMessage = document.querySelector(".empty");

const emptyMessages = {
  pending: "Aucune fiche à traiter.",
  done: "Aucune fiche traitée."
};

for (const button of viewButtons) {
  button.addEventListener("click", () => {
    for (const viewButton of viewButtons) {
      viewButton.setAttribute("aria-pressed", String(viewButton === button));
    }

    emptyMessage.textContent = emptyMessages[button.dataset.view];
  });
}
