import {
  fetchSpotPrices,
  fetchPriceHistory,
  networkLogs,
  clearNetworkLogs,
} from "./api.js";

import { DEFAULT_CURRENCY } from "./config.js";

import {
  calculateChangePct,
  validateWeight,
  convertOunceToGram,
  calculateJewelryValue,
} from "./calculator.js";

import {
  setStatus,
  setBusy,
  renderSkeleton,
  renderCards,
  formatTimestamp,
  renderEstimate,
  showWeightError,
  renderLogs,
  renderCatalogue,
} from "./ui.js";

import {
  getCatalogue,
  getCatalogueItem,
  createCatalogueItem,
  updateCatalogueItem,
  patchCatalogueItem,
} from "./catalogue-api.js";

import {
  getCatalogueState,
  setCatalogueState,
  addCatalogueItem,
  updateCatalogueState,
} from "./catalogue-state.js";

const currencySelect = document.getElementById("currency-select");
const lastUpdated = document.getElementById("last-updated-text");
const cardsContainer = document.getElementById("cards-container");
const estimatorForm = document.getElementById("estimator-form");
const weightInput = document.getElementById("input-weight");
const metalSelect = document.getElementById("estimator-metal-select");
const puritySelect = document.getElementById("estimator-purity-select");
const catalogueSearch = document.getElementById("catalogue-search");
const catalogueStatus = document.getElementById("catalogue-status");
const catalogueSort = document.getElementById("catalogue-sort");
const catalogueContainer = document.getElementById("catalogue-container");

let currentSpot = null;

currencySelect.value = localStorage.getItem("currency") || DEFAULT_CURRENCY;

async function loadPrices() {
  setBusy(true);
  setStatus("loading", "Chargement des prix...");
  renderSkeleton(2);

  try {
    const spot = await fetchSpotPrices(currencySelect.value);
    currentSpot = spot;

    const [previous, last] = await fetchPriceHistory(2);
    const gold = spot.metals.find((metal) => metal.symbol === "XAU");
    gold.changePct = calculateChangePct(previous.c, last.c);

    renderCards(spot);
    if (weightInput.value === "") {
      renderEstimate(0, spot.currency);
    } else {
      updateEstimate();
    }
    lastUpdated.textContent = formatTimestamp(spot.updatedAt);
    setStatus(
      "success",
      spot.isStale ? "Attention : données non à jour." : "Prix à jour.",
    );
  } catch (error) {
    cardsContainer.replaceChildren();
    setStatus("error", error.message);
    currentSpot = null;
  } finally {
    setBusy(false);
    renderLogs(networkLogs);
  }
}

async function loadCatalogue() {
  try {
    const items = await getCatalogue();

    setCatalogueState(items);
    renderCatalogue(getCatalogueState());
  } catch (error) {
    console.error("Failed to load catalogue:", error);
  }
}

function searchCatalogue() {
  const searchTerm = catalogueSearch.value.toLowerCase().trim();
  const selectedStatus = catalogueStatus.value;
  const selectedSort = catalogueSort.value;

  const filteredItems = getCatalogueState().filter((item) => {
    const matchesSearch = item.title.toLowerCase().includes(searchTerm);

    const matchesStatus =
      selectedStatus === "all" || item.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  if (selectedSort === "title") {
    filteredItems.sort((a, b) => a.title.localeCompare(b.title));
  } else if (selectedSort === "price") {
    filteredItems.sort((a, b) => a.price - b.price);
  } else if (selectedSort === "date") {
    filteredItems.sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  renderCatalogue(filteredItems);
}

document.getElementById("btn-refresh").addEventListener("click", loadPrices);
document.getElementById("btn-retry").addEventListener("click", loadPrices);
currencySelect.addEventListener("change", () => {
  localStorage.setItem("currency", currencySelect.value);
  loadPrices();
});

function updateEstimate() {
  const error = validateWeight(weightInput.value);
  showWeightError(error || "");

  if (error || !currentSpot) {
    renderEstimate(0, currencySelect.value);
    return;
  }

  const metal = currentSpot.metals.find((m) => m.symbol === metalSelect.value);
  const gramPrice = convertOunceToGram(metal.pricePerOunce);
  const value = calculateJewelryValue(
    weightInput.value,
    gramPrice,
    puritySelect.value,
  );
  renderEstimate(value, currentSpot.currency);
}

function updatePurityOptions() {
  const options = [...puritySelect.options];
  options.forEach((option) => {
    option.disabled = option.dataset.metal !== metalSelect.value;
  });
  if (puritySelect.options[puritySelect.selectedIndex].disabled) {
    puritySelect.value = options.find((option) => !option.disabled).value;
  }
}

weightInput.addEventListener("input", updateEstimate);
puritySelect.addEventListener("change", updateEstimate);
metalSelect.addEventListener("change", () => {
  updatePurityOptions();
  updateEstimate();
});
estimatorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  updateEstimate();
});

updatePurityOptions();

document.getElementById("btn-clear-logs").addEventListener("click", () => {
  clearNetworkLogs();
  renderLogs(networkLogs);
});

loadPrices();
loadCatalogue();
catalogueSearch.addEventListener("input", searchCatalogue);
catalogueStatus.addEventListener("change", searchCatalogue);
catalogueSort.addEventListener("change", searchCatalogue);

let editingItemId = null;

catalogueContainer.addEventListener("click", async (event) => {
  const statusButton = event.target.closest("button[data-status-id]");

  if (statusButton) {
    const item = getCatalogueState().find(
      (item) => String(item.id) === statusButton.dataset.statusId,
    );

    if (!item) return;

    const changes = {
      status: item.status === "available" ? "unavailable" : "available",
    };

    statusButton.disabled = true;

    try {
      const updatedItem = await patchCatalogueItem(item.id, changes);

      updateCatalogueState(item.id, {
        ...item,
        ...updatedItem,
      });

      searchCatalogue();

      const feedback = document.querySelector("#catalogue-feedback");
      feedback.textContent = "Statut modifié avec succès !";
      feedback.className = "success-message";
    } catch (error) {
      console.error("Failed to update item status:", error);

      const feedback = document.querySelector("#catalogue-feedback");
      feedback.textContent = "Impossible de modifier le statut. Réessayez.";
      feedback.className = "error-message";
    } finally {
      statusButton.disabled = false;
    }

    return;
  }

  const editButton = event.target.closest("button[data-edit-id]");

  if (editButton) {
    const item = getCatalogueState().find(
      (item) => String(item.id) === editButton.dataset.editId,
    );

    if (!item) return;
    editingItemId = item.id;

    const submitButton = document.querySelector(
      '#catalogue-form button[type="submit"]',
    );

    submitButton.textContent = "Modifier l'article";

    document.querySelector("#new-item-title").value = item.title;
    document.querySelector("#new-item-description").value = item.description;
    document.querySelector("#new-item-price").value = item.price;

    document.querySelector("#catalogue-form").scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    return;
  }
  const button = event.target.closest("button[data-id]");

  if (!button) return;
  button.disabled = true;
  button.textContent = "Chargement...";

  try {
    const item = await getCatalogueItem(button.dataset.id);

    const article = button.closest(".catalogue-item");
    const detailsContainer = article.querySelector(".catalogue-details");

    const details = document.createElement("div");

    const id = document.createElement("p");
    id.textContent = `ID: ${item.id}`;

    const title = document.createElement("p");
    title.textContent = `Title: ${item.title}`;

    const description = document.createElement("p");
    description.textContent = `Description: ${item.description}`;

    const price = document.createElement("p");
    price.textContent = `Price: ${item.price} MAD`;

    const status = document.createElement("p");
    status.textContent = `Status: ${item.status}`;

    const date = document.createElement("p");
    date.textContent = `Date: ${item.date}`;

    details.append(id, title, description, price, status, date);
    detailsContainer.replaceChildren(details);
  } catch (error) {
    console.error("Failed to load article details:", error);
  } finally {
    button.disabled = false;
    button.textContent = "Voir les détails";
  }
});

const catalogueForm = document.querySelector("#catalogue-form");

catalogueForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const submitButton = catalogueForm.querySelector('button[type="submit"]');
  const feedback = document.querySelector("#catalogue-feedback");

  const title = document.querySelector("#new-item-title").value.trim();
  const description = document
    .querySelector("#new-item-description")
    .value.trim();
  const price = Number(document.querySelector("#new-item-price").value);

  const titleError = document.querySelector("#title-error");
  const descriptionError = document.querySelector("#description-error");
  const priceError = document.querySelector("#price-error");

  // Clear previous validation messages
  titleError.textContent = "";
  descriptionError.textContent = "";
  priceError.textContent = "";

  let isValid = true;

  if (title.length < 3 || title.length > 80) {
    titleError.textContent = "Title must be between 3 and 80 characters.";
    isValid = false;
  }

  if (description.length < 10) {
    descriptionError.textContent =
      "Description must contain at least 10 characters.";
    isValid = false;
  }

  if (!Number.isFinite(price) || price <= 0) {
    priceError.textContent = "Price must be greater than 0.";
    isValid = false;
  }

  if (!isValid) return;

  const newItem = {
    title,
    description,
    price,
    status: "available",
    date: new Date().toISOString().split("T")[0],
  };

  const originalButtonText = submitButton.textContent;

  submitButton.disabled = true;
  submitButton.textContent = "Ajout en cours...";

  try {
    if (editingItemId !== null) {
      // Update existing item (PUT)
      const updatedItem = await updateCatalogueItem(editingItemId, newItem);

      updateCatalogueState(editingItemId, updatedItem);

      feedback.textContent = "Article modifié avec succès !";
    } else {
      // Create new item (POST)
      const createdItem = await createCatalogueItem(newItem);

      addCatalogueItem(createdItem);

      feedback.textContent = "Article ajouté avec succès !";
    }

    editingItemId = null;
    catalogueForm.reset();
    searchCatalogue();

    feedback.className = "success-message";
  } catch (error) {
    console.error("Failed to create catalogue item:", error);

    feedback.textContent =
      "Impossible d'ajouter l'article. Vérifiez votre connexion et réessayez.";
    feedback.className = "error-message";
  } finally {
    submitButton.disabled = false;
    submitButton.textContent =
      editingItemId === null ? "Ajouter l'article" : "Modifier l'article";
  }
});
