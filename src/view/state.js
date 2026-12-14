import { defaultApiBase } from "./api.js";
import { readApiBase, readDocuments, readProjectId, saveDocuments } from "./storage.js";
import { notify } from "./ui.js";

export const state = {
  page: "dashboard",
  projectId: readProjectId(),
  apiBase: readApiBase(defaultApiBase()),
  documents: [],
  dashboard: null,
  processingAll: false,
  search: { query: "", results: null, error: "", loading: false, limit: 10 },
  chat: { messages: [], loading: false, limit: 5 },
  chunks: { page: 1, pageSize: 20, items: null, error: "", loading: false },
};

export function currentProjectId() {
  const projectId = Number(state.projectId);
  if (!Number.isInteger(projectId) || projectId < 1) {
    throw new Error("Project ID must be a positive whole number.");
  }
  return projectId;
}

export function persistDocuments(projectId, documents) {
  saveDocuments(projectId, documents, notify);
}

export function switchProject(projectId) {
  state.projectId = projectId;
  state.documents = readDocuments(projectId);
  state.dashboard = null;
  state.processingAll = false;
  state.search = { query: "", results: null, error: "", loading: false, limit: state.search.limit };
  state.chat = { messages: [], loading: false, limit: state.chat.limit };
  state.chunks = { page: 1, pageSize: state.chunks.pageSize, items: null, error: "", loading: false };
}
