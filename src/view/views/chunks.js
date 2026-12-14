import { escapeHTML, pageHeading } from "../ui.js";

function metadataLabels(metadata) {
  if (!metadata || typeof metadata !== "object") return "";
  return Object.keys(metadata).slice(0, 4).map(function (key) {
    let value = metadata[key];
    if (value && typeof value === "object") value = JSON.stringify(value);
    return '<span class="metadata-chip">' + escapeHTML(key) + ": " + escapeHTML(value) + "</span>";
  }).join("");
}

export function renderChunks(state) {
  const chunks = state.chunks;
  let tableContent;
  if (chunks.loading) {
    tableContent = '<tr><td colspan="4"><span class="loading"><span class="spinner"></span>Loading chunks…</span></td></tr>';
  } else if (chunks.error) {
    tableContent = '<tr><td colspan="4"><div class="inline-error">' + escapeHTML(chunks.error) + "</div></td></tr>";
  } else if (!chunks.items || chunks.items.length === 0) {
    tableContent = '<tr><td colspan="4"><div class="empty-inline">No chunks on this page. Process a document to create searchable chunks.</div></td></tr>';
  } else {
    tableContent = chunks.items.map(function (chunk) {
      const metadata = JSON.stringify(chunk.chunk_metadata || {});
      return "<tr><td>" + escapeHTML(chunk.chunk_id) + '</td><td class="chunk-cell">' + escapeHTML(chunk.chunk_text) + '<div class="metadata">' + metadataLabels(chunk.chunk_metadata) + '</div></td><td>' + escapeHTML(chunk.chunk_order) + '</td><td><span class="metadata-json" title="' + escapeHTML(metadata) + '">' + escapeHTML(metadata) + "</span></td></tr>";
    }).join("");
  }
  const hasNext = chunks.items && chunks.items.length === chunks.pageSize;
  return pageHeading("INDEX CONTENT", "Chunks explorer", "Inspect processed text chunks and the metadata returned by the API.") +
    '<section class="panel"><div class="table-toolbar"><div><h2>Project chunks</h2><p class="field-hint">Page ' + chunks.page + " · Project " + escapeHTML(state.projectId) + '</p></div><label class="limit-control" for="chunk-page-size">Rows<select id="chunk-page-size"><option value="10"' + (chunks.pageSize === 10 ? " selected" : "") + '>10</option><option value="20"' + (chunks.pageSize === 20 ? " selected" : "") + '>20</option><option value="50"' + (chunks.pageSize === 50 ? " selected" : "") + '>50</option><option value="100"' + (chunks.pageSize === 100 ? " selected" : "") + ">100</option></select></label></div>" +
    '<div class="chunk-table-wrap"><table class="chunk-table"><thead><tr><th>Chunk ID</th><th>Content</th><th>Order</th><th>Metadata</th></tr></thead><tbody>' + tableContent + "</tbody></table></div>" +
    '<div class="pagination"><span>Page ' + chunks.page + (chunks.items ? " · " + chunks.items.length + " records" : "") + '</span><div class="pagination-actions"><button class="button button-secondary" id="chunks-previous"' + (chunks.page <= 1 || chunks.loading ? " disabled" : "") + '>Previous</button><button class="button button-secondary" id="chunks-next"' + (!hasNext || chunks.loading ? " disabled" : "") + ">Next</button></div></div></section>";
}
