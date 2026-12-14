import { emptyState, escapeHTML, formatDate, formatSize, icon, pageHeading, statusBadge } from "../ui.js";

export function renderDocuments(state) {
  const uploadMarkup = '<label class="upload-zone" id="upload-zone"><span><span class="upload-icon">' + icon("upload") + '</span><strong>Drop a PDF here, or <span>browse files</span></strong><p>Upload a PDF document to your current project.</p><input id="file-input" type="file" accept=".pdf,application/pdf"><span class="button button-secondary">Choose PDF</span><small class="upload-hint">Maximum file size is enforced by the API.</small></span></label>';
  const listMarkup = state.documents.length
    ? state.documents.slice().reverse().map(function (doc) {
      const detail = doc.error ? '<small class="document-error">' + escapeHTML(doc.error) + "</small>" : '<small>' + escapeHTML(doc.fileId) + " · " + escapeHTML(formatSize(doc.size)) + " · " + escapeHTML(formatDate(doc.uploadedAt)) + "</small>";
      const processButton = '<button class="button button-secondary" data-process="' + escapeHTML(doc.fileId) + '"' + (doc.status === "processing" ? " disabled" : "") + ">" + (doc.status === "processed" ? "Process again" : doc.status === "processing" ? "Processing…" : "Process") + "</button>";
      return '<div class="document-item"><span class="file-icon">' + icon("file") + '</span><div class="document-detail"><strong title="' + escapeHTML(doc.name) + '">' + escapeHTML(doc.name) + "</strong>" + detail + '</div>' + statusBadge(doc) + '<div class="document-actions">' + processButton + "</div></div>";
    }).join("")
    : emptyState("files", "Your document library is empty", "Upload a PDF to begin. Uploaded files are associated with the selected project.");

  const dashboard = state.dashboard;
  const chunksAvailable = dashboard && dashboard.chunkCount > 0;
  const hasIndex = dashboard && dashboard.indexInfo && Number(dashboard.indexInfo.record_count) > 0;
  const indexCard = '<article class="panel index-card"><div><h2>Vector index</h2><p class="field-hint">Index processed chunks to enable semantic search and grounded answers.</p></div><div class="index-state"><span class="index-state-icon ' + (hasIndex ? "ready" : "") + '">' + icon("database") + '</span><span><strong>' + (hasIndex ? "Index available" : "Index not ready") + '</strong><small>' + (hasIndex ? Number(dashboard.indexInfo.record_count).toLocaleString() + " indexed vectors" : "Process documents first") + "</small></span></div><button class=\"button button-primary\" id=\"index-button\"" + (chunksAvailable ? "" : " disabled") + ">" + icon("refresh") + " Rebuild vector index</button><small class=\"field-hint\">Rebuilding replaces the current vector collection.</small></article>";
  const processSettings = '<article class="panel"><div class="panel-heading"><div><h2>Processing settings</h2><p>Applied to the next document.</p></div></div><div class="form-row"><div class="setting-field"><label class="field-label" for="chunk-size">Chunk size</label><input class="number-input" type="number" id="chunk-size" min="1" value="100"></div><div class="setting-field"><label class="field-label" for="overlap-size">Overlap</label><input class="number-input" type="number" id="overlap-size" min="0" value="20"></div></div><div class="side-note"><h3>How it works</h3><p>Processing splits each uploaded file into searchable text chunks. You can then rebuild the vector index for semantic search and question answering.</p></div></article>';

  return pageHeading("LIBRARY", "Documents", "Upload PDFs, process them into searchable chunks, and manage the knowledge in your project.",
    state.documents.some(function (doc) { return doc.status === "uploaded" || doc.status === "error"; })
      ? '<button class="button button-secondary" id="process-all"' + (state.processingAll ? " disabled" : "") + ">Process all pending</button>"
      : "") +
    '<div class="content-grid"><div class="stack"><article class="panel"><div class="panel-heading"><div><h2>Upload document</h2><p>PDF files are uploaded to the selected project.</p></div></div>' + uploadMarkup + '</article><article class="panel"><div class="panel-heading"><div><h2>Document library</h2><p>' + state.documents.length + (state.documents.length === 1 ? " file" : " files") + " tracked for project " + escapeHTML(state.projectId) + '</p></div><button class="inline-link" data-page="chunks">Browse chunks</button></div><div class="document-list">' + listMarkup + "</div></article></div><aside class=\"stack\">" + processSettings + indexCard + "</aside></div>";
}
