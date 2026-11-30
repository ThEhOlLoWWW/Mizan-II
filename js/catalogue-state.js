let catalogue = [];

export function getCatalogueState() {
  return catalogue;
}

export function setCatalogueState(items) {
  catalogue = items;
}

export function addCatalogueItem(item) {
  catalogue.unshift(item);
}

export function updateCatalogueState(id, updatedItem) {
  catalogue = catalogue.map((item) => (item.id === id ? updatedItem : item));
}

export function deleteCatalogueItem(id) {
  catalogue = catalogue.filter((item) => item.id !== id);
}
