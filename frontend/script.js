
const API_URL = "https://maets-hub.onrender.com/api/games";

const gameGrid = document.getElementById("gameGrid");
const gameDialog = document.getElementById("gameDialog");
const confirmDialog = document.getElementById("confirmDialog");
const gameForm = document.getElementById("gameForm");
const searchInput = document.getElementById("searchInput");
const platformFilter = document.getElementById("platformFilter");
const ratingInput = document.getElementById("rating");
const formMessage = document.getElementById("formMessage");

let games = [];
let deleteId = null;

async function request(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Ocorreu um erro.");
  return data;
}

async function loadGames() {
  gameGrid.setAttribute("aria-busy", "true");
  try {
    const term = encodeURIComponent(searchInput.value.trim());
    games = await request(`${API_URL}?search=${term}`);
    renderGames();
  } catch (error) {
    gameGrid.innerHTML = `<p class="empty-state">${escapeHTML(error.message)}</p>`;
  } finally {
    gameGrid.setAttribute("aria-busy", "false");
  }
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderGames() {
  const filtered = games.filter(game =>
    !platformFilter.value || game.platform === platformFilter.value
  );

  document.getElementById("gameCount").textContent =
    `${filtered.length} ${filtered.length === 1 ? "JOGO" : "JOGOS"}`;

  if (!filtered.length) {
    gameGrid.innerHTML = `<p class="empty-state">Nenhum jogo encontrado. Adicione um título à sua coleção.</p>`;
    return;
  }

  gameGrid.innerHTML = filtered.map(game => `
    <article class="game-card">
      <div class="cover-wrap">
        ${game.cover_path
          ? `<img src="${escapeHTML(new URL(game.cover_path, API_URL).href)}" alt="Capa de ${escapeHTML(game.name)}" loading="lazy">`
          : `<div class="cover-placeholder" aria-label="Jogo sem capa">MAETS</div>`}

        <span class="platform-tag">${escapeHTML(game.platform)}</span>
      </div>

      <div class="game-info">
        <h3 class="game-title" title="${escapeHTML(game.name)}">
          ${escapeHTML(game.name)}
        </h3>

        <p class="game-meta">${escapeHTML(game.genre)}</p>

        <div class="stars" aria-label="Avaliação: ${game.rating} de 5 estrelas">
          ${"★".repeat(game.rating)}${"☆".repeat(5 - game.rating)}
        </div>

        <div class="card-actions">
          <button class="small-button" data-action="edit" data-id="${game.id}">
            Editar
          </button>

          ${game.game_file_path
            ? `<a class="small-button" href="${escapeHTML(new URL(game.game_file_path, API_URL).href)}" download="${escapeHTML(game.game_file_name || "jogo")}">Baixar arquivo</a>`
            : ""}

          <button class="small-button delete" data-action="delete" data-id="${game.id}">
            Excluir
          </button>
        </div>
      </div>
    </article>
  `).join("");
}

function setRating(value) {
  ratingInput.value = value;

  document.querySelectorAll("#ratingControl button").forEach(button => {
    const active = Number(button.dataset.rating) <= value;

    button.classList.toggle("active", active);

    button.setAttribute(
      "aria-pressed",
      String(Number(button.dataset.rating) === value)
    );
  });
}

function resetForm() {
  gameForm.reset();

  document.getElementById("gameId").value = "";
  document.getElementById("dialogTitle").textContent = "Adicionar jogo";
  document.getElementById("coverCurrent").textContent = "";
  document.getElementById("gameFileCurrent").textContent = "";
  document.getElementById("saveButton").textContent = "Salvar jogo";

  formMessage.textContent = "";

  setRating(5);
}

function openNewGame() {
  resetForm();
  gameDialog.showModal();
}

async function openEditGame(id) {
  const game = games.find(item => item.id === Number(id));

  if (!game) return;

  resetForm();

  document.getElementById("gameId").value = game.id;
  document.getElementById("name").value = game.name;
  document.getElementById("genre").value = game.genre;
  document.getElementById("platform").value = game.platform;

  setRating(game.rating);

  document.getElementById("dialogTitle").textContent = "Editar jogo";
  document.getElementById("saveButton").textContent = "Salvar alterações";

  document.getElementById("coverCurrent").textContent =
    game.cover_path
      ? "Uma capa já está cadastrada. Envie outra para substituí-la."
      : "Nenhuma capa cadastrada.";

  document.getElementById("gameFileCurrent").textContent =
    game.game_file_name
      ? `Arquivo atual: ${game.game_file_name}. Envie outro para substituí-lo.`
      : "Nenhum arquivo compactado cadastrado.";

  gameDialog.showModal();
}

gameGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");

  if (!button) return;

  if (button.dataset.action === "edit") {
    openEditGame(button.dataset.id);
  }

  if (button.dataset.action === "delete") {
    deleteId = Number(button.dataset.id);
    confirmDialog.showModal();
  }
});

gameForm.addEventListener("submit", async event => {
  event.preventDefault();

  formMessage.textContent = "";

  if (!ratingInput.value) {
    formMessage.textContent = "Selecione uma avaliação.";
    return;
  }

  const formData = new FormData(gameForm);
  const id = document.getElementById("gameId").value;
  const url = id ? `${API_URL}/${id}` : API_URL;
  const method = id ? "PUT" : "POST";

  const saveButton = document.getElementById("saveButton");

  saveButton.disabled = true;
  saveButton.textContent = "Salvando...";

  try {
    await request(url, {
      method,
      body: formData
    });

    gameDialog.close();
    resetForm();

    await loadGames();

  } catch (error) {
    formMessage.textContent = error.message;

  } finally {
    saveButton.disabled = false;

    saveButton.textContent =
      id ? "Salvar alterações" : "Salvar jogo";
  }
});

document.getElementById("openFormButton")
  .addEventListener("click", openNewGame);

document.getElementById("closeDialogButton")
  .addEventListener("click", () => gameDialog.close());

document.getElementById("cancelButton")
  .addEventListener("click", () => gameDialog.close());

document.getElementById("keepGameButton")
  .addEventListener("click", () => confirmDialog.close());

document.getElementById("confirmDeleteButton")
  .addEventListener("click", async () => {

    if (!deleteId) return;

    const button = document.getElementById("confirmDeleteButton");

    button.disabled = true;

    try {
      await request(`${API_URL}/${deleteId}`, {
        method: "DELETE"
      });

      confirmDialog.close();
      deleteId = null;

      await loadGames();

    } catch (error) {
      alert(error.message);

    } finally {
      button.disabled = false;
    }
  });

document.querySelectorAll("#ratingControl button").forEach(button => {
  button.addEventListener("click", () =>
    setRating(Number(button.dataset.rating))
  );
});

searchInput.addEventListener("input", loadGames);
platformFilter.addEventListener("change", renderGames);

loadGames();
