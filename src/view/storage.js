function readStored(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch (error) {
    console.warn("Browser storage is unavailable.", error);
    return fallback;
  }
}

export function writeStored(key, value, notify) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    notify("Could not save this setting in browser storage.", true);
    console.warn("Browser storage is unavailable.", error);
  }
}

export function readProjectId() {
  return Number(readStored("documind:project", "1")) || 1;
}

export function readApiBase(fallback) {
  return readStored("documind:api-base", fallback);
}

export function readDocuments(projectId) {
  try {
    const documents = JSON.parse(readStored("documind:documents:" + projectId, "[]"));
    return Array.isArray(documents) ? documents : [];
  } catch (error) {
    console.warn("Saved document list could not be read.", error);
    return [];
  }
}

export function saveDocuments(projectId, documents, notify) {
  writeStored("documind:documents:" + projectId, JSON.stringify(documents), notify);
}
