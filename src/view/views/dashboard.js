import { escapeHTML, formatDate, icon, pageHeading, statusBadge } from "../ui.js";

export function renderDashboard(state) {
  const data = state.dashboard;
  const docs = state.documents;
  const chunkValue = data && data.chunkCount !== null ? data.chunkCount.toLocaleString() : data && data.loading ? "…" : "—";
  const indexReady = Boolean(data && data.indexInfo && Number(data.indexInfo.record_count) > 0);
  const indexValue = data && data.loading ? "Checking" : data && data.indexError ? "Unavailable" : indexReady ? "Indexed" : "Not indexed";
  const indexNote = indexReady
    ? Number(data.indexInfo.record_count).toLocaleString() + " vectors available"
    : data && data.loading
      ? "Checking vector collection"
      : "Build an index after processing";
  const error = data && data.error ? '<div class="inline-error">' + escapeHTML(data.error) + "</div>" : "";
  const recent = docs.length
    ? docs.slice(-4).reverse().map(function (doc) {
      return '<div class="document-row"><span class="file-icon">' + icon("file") + '</span><span class="document-info"><strong>' + escapeHTML(doc.name) + "</strong><small>" + escapeHTML(formatDate(doc.uploadedAt)) + '</small></span>' + statusBadge(doc) + "</div>";
    }).join("")
    : '<div class="empty-inline">No documents yet. Upload a PDF to get started.</div>';

  return pageHeading("YOUR WORKSPACE", "Good to see you.", "A clear view of your documents, indexed knowledge, and recent activity.") +
    error +
    '<section class="hero-card"><div class="hero-copy"><span class="eyebrow">DOCUMENT INTELLIGENCE</span><h2>Make your documents work smarter.</h2><p>Bring your files together, find the details that matter, and get grounded answers in seconds.</p></div><button class="button" data-page="documents">Upload a document ' + icon("arrow") + "</button></section>" +
    '<section class="stats-grid">' +
    '<article class="stat-card"><div class="stat-top"><span>Documents</span><span class="stat-icon">' + icon("files") + '</span></div><strong class="stat-value">' + docs.length.toLocaleString() + '</strong><span class="stat-note">Tracked in this browser</span></article>' +
    '<article class="stat-card"><div class="stat-top"><span>Total chunks</span><span class="stat-icon green">' + icon("chunk") + '</span></div><strong class="stat-value">' + escapeHTML(chunkValue) + '</strong><span class="stat-note">' + (data && data.loading ? "Loading stored chunks" : "Across this project") + '</span></article>' +
    '<article class="stat-card"><div class="stat-top"><span>Indexing status</span><span class="stat-icon ' + (indexReady ? "green" : "amber") + '">' + icon("database") + '</span></div><strong class="stat-value" style="font-size:20px">' + escapeHTML(indexValue) + '</strong><span class="stat-note">' + escapeHTML(indexNote) + "</span></article>" +
    "</section>" +
    '<section class="dashboard-grid"><article class="panel"><div class="panel-heading"><div><h2>Recent documents</h2><p>Your latest uploaded files</p></div><button class="inline-link" data-page="documents">View all</button></div><div class="recent-list">' + recent + '</div></article>' +
    '<article class="panel"><div class="panel-heading"><div><h2>Quick access</h2><p>Pick up where you left off</p></div></div><div class="quick-grid">' +
    '<button class="quick-card" data-page="ask"><span>' + icon("message") + '</span><strong>Ask a question</strong><small>Get an answer grounded in your files</small></button>' +
    '<button class="quick-card" data-page="search"><span>' + icon("search") + '</span><strong>Search knowledge</strong><small>Find relevant passages by meaning</small></button>' +
    '<button class="quick-card" data-page="chunks"><span>' + icon("layers") + '</span><strong>Explore chunks</strong><small>Inspect processed text and metadata</small></button>' +
    '<button class="quick-card" data-page="documents"><span>' + icon("upload") + '</span><strong>Manage files</strong><small>Upload and process documents</small></button>' +
    "</div></article></section>";
}
