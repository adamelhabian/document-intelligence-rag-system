import { normalizeApiBase, request } from "./api.js";
import { readDocuments, writeStored } from "./storage.js";
import { escapeHTML, icon, notify } from "./ui.js";
import { currentProjectId, persistDocuments, state, switchProject } from "./state.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderDocuments } from "./views/documents.js";
import { renderChat } from "./views/chat.js";
import { renderSearch } from "./views/search.js";
import { renderChunks } from "./views/chunks.js";

const PAGE_TITLES = {
  dashboard: "Overview",
  documents: "Documents",
  ask: "Ask documents",
  search: "Semantic search",
  chunks: "Chunks explorer",
};
const CHUNK_SCAN_SIZE = 100;

function api(path, options) {
  return request(state.apiBase, path, options);
}

function render() {
  document.getElementById("page-breadcrumb").textContent = PAGE_TITLES[state.page];
  document.querySelectorAll(".nav-link").forEach(function (link) {
    link.classList.toggle("active", link.dataset.page === state.page);
  });
  const container = document.getElementById("page-content");
  if (state.page === "dashboard") container.innerHTML = renderDashboard(state);
  if (state.page === "documents") container.innerHTML = renderDocuments(state);
  if (state.page === "ask") container.innerHTML = renderChat(state);
  if (state.page === "search") container.innerHTML = renderSearch(state);
  if (state.page === "chunks") container.innerHTML = renderChunks(state);
}

async function fetchChunkCount() {
  let total = 0;
  let page = 1;
  while (true) {
    const result = await api("/data/chunks/" + currentProjectId() + "?page_no=" + page + "&page_size=" + CHUNK_SCAN_SIZE);
    const records = Array.isArray(result.chunks) ? result.chunks : [];
    total += records.length;
    if (records.length < CHUNK_SCAN_SIZE) return total;
    page += 1;
  }
}

async function fetchIndexInfo() {
  const result = await api("/nlp/index/info/" + currentProjectId());
  return result.collection_info || null;
}

async function refreshDocumentsMetrics() {
  const project = state.projectId;
  const results = await Promise.allSettled([fetchChunkCount(), fetchIndexInfo()]);
  if (state.projectId !== project) return;
  const chunkCount = results[0].status === "fulfilled" ? results[0].value : null;
  const indexInfo = results[1].status === "fulfilled" ? results[1].value : null;
  const errors = results.filter(function (result) { return result.status === "rejected"; })
    .map(function (result) { return result.reason.message; });
  state.dashboard = {
    loading: false,
    chunkCount: chunkCount,
    indexInfo: indexInfo,
    error: errors.length ? "Could not refresh project metrics: " + errors.join(" ") : "",
    indexError: results[1].status === "rejected" ? results[1].reason.message : "",
  };
  if (state.page === "documents") render();
}

async function refreshDashboard() {
  state.dashboard = { loading: true, chunkCount: null, indexInfo: null, error: "", indexError: "" };
  render();
  const project = state.projectId;
  const results = await Promise.allSettled([fetchChunkCount(), fetchIndexInfo()]);
  if (state.page !== "dashboard" || state.projectId !== project) return;
  const chunkResult = results[0];
  const indexResult = results[1];
  const errors = [];
  if (chunkResult.status === "fulfilled") {
    state.dashboard.chunkCount = chunkResult.value;
  } else {
    state.dashboard.chunkCount = null;
    errors.push("Could not load chunk totals: " + chunkResult.reason.message);
  }
  if (indexResult.status === "fulfilled") {
    state.dashboard.indexInfo = indexResult.value;
  } else {
    state.dashboard.indexError = indexResult.reason.message;
    errors.push("Could not load indexing status: " + indexResult.reason.message);
  }
  state.dashboard.loading = false;
  state.dashboard.error = errors.join(" ");
  render();
}

async function loadChunks() {
  state.chunks.loading = true;
  state.chunks.error = "";
  render();
  const project = state.projectId;
  const page = state.chunks.page;
  const pageSize = state.chunks.pageSize;
  try {
    const result = await api("/data/chunks/" + currentProjectId() + "?page_no=" + page + "&page_size=" + pageSize);
    if (state.page !== "chunks" || state.projectId !== project || state.chunks.page !== page) return;
    state.chunks.items = Array.isArray(result.chunks) ? result.chunks : [];
  } catch (error) {
    if (state.page !== "chunks" || state.projectId !== project) return;
    state.chunks.items = null;
    state.chunks.error = error.message;
  } finally {
    if (state.page === "chunks" && state.projectId === project && state.chunks.page === page) {
      state.chunks.loading = false;
      render();
    }
  }
}

function setPage(page) {
  if (!PAGE_TITLES[page]) return;
  state.page = page;
  document.getElementById("sidebar").classList.remove("open");
  render();
  if (page === "dashboard") refreshDashboard();
  if (page === "chunks") loadChunks();
  if (page === "documents") refreshDocumentsMetrics();
}

function updateDocumentsAfterProjectChange(projectId) {
  switchProject(projectId);
  render();
  if (state.page === "dashboard") refreshDashboard();
  if (state.page === "chunks") loadChunks();
  if (state.page === "documents") refreshDocumentsMetrics();
}

async function uploadFile(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
    notify("Only PDF documents can be uploaded here.", true);
    return;
  }
  if (file.type && file.type !== "application/pdf") {
    notify("The selected file is not recognized as a PDF.", true);
    return;
  }
  const zone = document.getElementById("upload-zone");
  if (zone) zone.innerHTML = '<span class="loading"><span class="spinner"></span>Uploading ' + escapeHTML(file.name) + "…</span>";
  const projectId = currentProjectId();
  const formData = new FormData();
  formData.append("file", file);
  try {
    const result = await api("/data/upload/" + projectId, { method: "POST", body: formData });
    if (!result.file_id) throw new Error("The upload response did not include a file ID.");
    const documents = projectId === state.projectId ? state.documents : readDocuments(projectId);
    documents.push({
      fileId: result.file_id,
      name: file.name,
      size: file.size,
      uploadedAt: new Date().toISOString(),
      status: "uploaded",
    });
    persistDocuments(projectId, documents);
    if (projectId === state.projectId) {
      state.documents = documents;
      render();
    }
    notify("Document uploaded successfully.");
  } catch (error) {
    notify("Upload failed: " + error.message, true);
    if (state.page === "documents") render();
  }
}

function processingOptions() {
  const size = Number(document.getElementById("chunk-size") && document.getElementById("chunk-size").value);
  const overlap = Number(document.getElementById("overlap-size") && document.getElementById("overlap-size").value);
  if (!Number.isInteger(size) || size < 1) throw new Error("Chunk size must be a positive whole number.");
  if (!Number.isInteger(overlap) || overlap < 0 || overlap >= size) throw new Error("Overlap must be a whole number smaller than the chunk size.");
  return { chunk_size: size, overlap_size: overlap, do_reset: 0 };
}

async function processDocument(fileId, projectId, options) {
  projectId = projectId || currentProjectId();
  if (!options) {
    try {
      options = processingOptions();
    } catch (error) {
      notify(error.message, true);
      return false;
    }
  }
  const documents = projectId === state.projectId ? state.documents : readDocuments(projectId);
  const record = documents.find(function (item) { return item.fileId === fileId; });
  if (!record) {
    notify("This uploaded file is not in the browser's saved document list.", true);
    return false;
  }
  record.status = "processing";
  delete record.error;
  persistDocuments(projectId, documents);
  if (projectId === state.projectId) render();
  try {
    const result = await api("/data/process/" + projectId, {
      method: "POST",
      body: JSON.stringify(Object.assign({ file_id: fileId }, options)),
    });
    record.status = "processed";
    record.processedChunks = result.inserted_chunks;
    record.processedAt = new Date().toISOString();
    persistDocuments(projectId, documents);
    notify("Processed " + (result.inserted_chunks || 0) + " chunks from " + record.name + ".");
    if (projectId === state.projectId) {
      render();
      if (state.page === "dashboard") refreshDashboard();
      if (state.page === "documents") refreshDocumentsMetrics();
    }
    return true;
  } catch (error) {
    record.status = "error";
    record.error = error.message;
    persistDocuments(projectId, documents);
    notify("Processing failed: " + error.message, true);
    if (projectId === state.projectId) render();
    return false;
  }
}

async function processAll() {
  const pending = state.documents.filter(function (doc) { return doc.status === "uploaded" || doc.status === "error"; });
  if (!pending.length || state.processingAll) return;
  const projectId = currentProjectId();
  let options;
  try {
    options = processingOptions();
  } catch (error) {
    notify(error.message, true);
    return;
  }
  state.processingAll = true;
  render();
  let completed = 0;
  for (const doc of pending) {
    if (await processDocument(doc.fileId, projectId, options)) completed += 1;
  }
  if (projectId === state.projectId) state.processingAll = false;
  notify("Finished processing: " + completed + " of " + pending.length + " documents succeeded.", completed !== pending.length);
  if (projectId === state.projectId) {
    if (state.page === "dashboard") refreshDashboard();
    if (state.page === "documents") render();
  }
}

async function rebuildIndex() {
  if (!window.confirm("Rebuilding the vector index replaces the current vector collection. Continue?")) return;
  const button = document.getElementById("index-button");
  if (button) {
    button.disabled = true;
    button.textContent = "Building index…";
  }
  try {
    const result = await api("/nlp/index/push/" + currentProjectId(), {
      method: "POST",
      body: JSON.stringify({ do_reset: 0 }),
    });
    notify("Vector index rebuilt with " + (result.inserted_items_count || 0) + " chunks.");
    if (state.page === "documents") await refreshDocumentsMetrics();
    if (state.page === "dashboard") refreshDashboard();
  } catch (error) {
    notify("Could not rebuild the vector index: " + error.message, true);
    if (state.page === "documents") render();
  }
}

async function runSearch(query) {
  state.search.query = query.trim();
  state.search.loading = true;
  state.search.results = null;
  state.search.error = "";
  const searchState = state.search;
  const project = state.projectId;
  render();
  try {
    const result = await api("/nlp/index/search/" + currentProjectId(), {
      method: "POST",
      body: JSON.stringify({ text: searchState.query, limit: searchState.limit }),
    });
    if (state.projectId === project && state.search === searchState) {
      searchState.results = Array.isArray(result.results) ? result.results : [];
    }
  } catch (error) {
    if (state.projectId === project && state.search === searchState) searchState.error = error.message;
  } finally {
    if (state.search === searchState) {
      searchState.loading = false;
      if (state.page === "search") render();
    }
  }
}

function scrollChatToBottom() {
  const chatLog = document.getElementById("chat-log");
  if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
}

async function askQuestion(query) {
  const text = query.trim();
  if (!text || state.chat.loading) return;
  const chatState = state.chat;
  const project = state.projectId;
  chatState.messages.push({ role: "user", content: text });
  const answerMessage = { role: "assistant", content: "", loading: true, sources: [] };
  chatState.messages.push(answerMessage);
  chatState.loading = true;
  render();
  scrollChatToBottom();
  const requestBody = JSON.stringify({ text: text, limit: chatState.limit });
  const responses = await Promise.allSettled([
    api("/nlp/index/answer/" + currentProjectId(), { method: "POST", body: requestBody }),
    api("/nlp/index/search/" + currentProjectId(), { method: "POST", body: requestBody }),
  ]);
  if (state.projectId !== project || state.chat !== chatState) return;
  const answerResponse = responses[0];
  const sourcesResponse = responses[1];
  if (answerResponse.status === "fulfilled") {
    answerMessage.content = answerResponse.value.answer || "The API returned an empty answer.";
    answerMessage.loading = false;
    if (sourcesResponse.status === "fulfilled") {
      answerMessage.sources = Array.isArray(sourcesResponse.value.results) ? sourcesResponse.value.results : [];
    } else {
      answerMessage.sourceError = true;
    }
  } else {
    answerMessage.content = "I couldn't answer that question: " + answerResponse.reason.message;
    answerMessage.loading = false;
    answerMessage.failed = true;
    if (sourcesResponse.status === "fulfilled") {
      answerMessage.sources = Array.isArray(sourcesResponse.value.results) ? sourcesResponse.value.results : [];
    }
  }
  chatState.loading = false;
  if (state.page === "ask") {
    render();
    scrollChatToBottom();
  }
}

function renderIconSlots() {
  document.querySelectorAll("[data-icon]").forEach(function (element) {
    element.innerHTML = icon(element.dataset.icon);
  });
}

document.addEventListener("click", function (event) {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    event.preventDefault();
    setPage(pageButton.dataset.page);
    return;
  }
  const processButton = event.target.closest("[data-process]");
  if (processButton) {
    processDocument(processButton.dataset.process);
    return;
  }
  const suggestion = event.target.closest("[data-suggestion]");
  if (suggestion) {
    askQuestion(suggestion.dataset.suggestion);
    return;
  }
  if (event.target.closest("#process-all")) processAll();
  if (event.target.closest("#index-button")) rebuildIndex();
  if (event.target.closest("#chunks-previous") && state.chunks.page > 1) {
    state.chunks.page -= 1;
    loadChunks();
  }
  if (event.target.closest("#chunks-next") && state.chunks.items && state.chunks.items.length === state.chunks.pageSize) {
    state.chunks.page += 1;
    loadChunks();
  }
});

document.addEventListener("submit", function (event) {
  if (event.target.id === "search-form") {
    event.preventDefault();
    const query = document.getElementById("search-query").value.trim();
    if (query) runSearch(query);
  }
  if (event.target.id === "chat-form") {
    event.preventDefault();
    const query = document.getElementById("chat-query").value.trim();
    if (query) askQuestion(query);
  }
  if (event.target.id === "settings-form") {
    event.preventDefault();
    try {
      state.apiBase = normalizeApiBase(document.getElementById("api-base").value);
      writeStored("documind:api-base", state.apiBase, notify);
      document.getElementById("settings-dialog").close();
      notify("API settings saved.");
      if (state.page === "dashboard") refreshDashboard();
      if (state.page === "chunks") loadChunks();
      if (state.page === "documents") refreshDocumentsMetrics();
    } catch (error) {
      notify("Invalid API URL: " + error.message, true);
    }
  }
});

document.addEventListener("change", function (event) {
  if (event.target.id === "file-input" && event.target.files && event.target.files[0]) {
    uploadFile(event.target.files[0]);
  }
  if (event.target.id === "search-limit") state.search.limit = Number(event.target.value);
  if (event.target.id === "chat-limit") state.chat.limit = Number(event.target.value);
  if (event.target.id === "chunk-page-size") {
    state.chunks.pageSize = Number(event.target.value);
    state.chunks.page = 1;
    loadChunks();
  }
  if (event.target.id === "project-id") {
    const value = Number(event.target.value);
    if (!Number.isInteger(value) || value < 1) {
      notify("Project ID must be a positive whole number.", true);
      event.target.value = state.projectId;
      return;
    }
    if (value !== state.projectId) {
      writeStored("documind:project", String(value), notify);
      updateDocumentsAfterProjectChange(value);
    }
  }
});

document.addEventListener("dragover", function (event) {
  const zone = event.target.closest("#upload-zone");
  if (!zone) return;
  event.preventDefault();
  zone.classList.add("dragover");
});

document.addEventListener("dragleave", function (event) {
  const zone = event.target.closest("#upload-zone");
  if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("dragover");
});

document.addEventListener("drop", function (event) {
  const zone = event.target.closest("#upload-zone");
  if (!zone) return;
  event.preventDefault();
  zone.classList.remove("dragover");
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  if (file) uploadFile(file);
});

document.getElementById("menu-toggle").addEventListener("click", function () {
  document.getElementById("sidebar").classList.toggle("open");
});

document.getElementById("settings-button").addEventListener("click", function () {
  document.getElementById("api-base").value = state.apiBase;
  document.getElementById("settings-dialog").showModal();
});

renderIconSlots();
document.getElementById("project-id").value = state.projectId;
state.documents = readDocuments(state.projectId);
render();
refreshDashboard();
