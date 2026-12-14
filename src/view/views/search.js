import { emptyState, escapeHTML, icon, pageHeading, prettyScore } from "../ui.js";

function renderResults(results) {
  if (!results || results.length === 0) {
    return emptyState("search", "No matching chunks found", "Try a different query, or make sure your documents have been processed and indexed.");
  }
  return '<div class="result-list">' + results.map(function (result, index) {
    return '<article class="result-card"><div class="result-card-head"><span class="result-number">RESULT ' + String(index + 1).padStart(2, "0") + '</span><span class="score-chip">' + escapeHTML(prettyScore(result.score)) + '</span></div><p class="result-text">' + escapeHTML(result.text || "") + "</p></article>";
  }).join("") + "</div>";
}

export function renderSearch(state) {
  const search = state.search;
  const resultsArea = search.loading
    ? '<div class="empty-state"><span class="loading"><span class="spinner"></span>Searching your indexed documents…</span></div>'
    : search.error
      ? '<div class="inline-error">' + escapeHTML(search.error) + "</div>"
      : search.results === null
        ? emptyState("search", "Search your knowledge", "Enter a natural-language question or phrase to find the most relevant chunks in your indexed documents.")
        : renderResults(search.results);
  return pageHeading("RETRIEVAL", "Semantic search", "Find relevant passages using meaning, not just exact keywords.") +
    '<div class="stack"><section class="panel search-panel"><form class="search-form" id="search-form"><input class="search-input" id="search-query" type="search" placeholder="e.g. What are the key project milestones?" value="' + escapeHTML(search.query) + '" required><button class="button button-primary" type="submit"' + (search.loading ? " disabled" : "") + ">" + icon("search") + " Search</button></form><label class=\"limit-control\" for=\"search-limit\">Results to retrieve<select id=\"search-limit\"><option value=\"5\"" + (search.limit === 5 ? " selected" : "") + '>5</option><option value="10"' + (search.limit === 10 ? " selected" : "") + '>10</option><option value="20"' + (search.limit === 20 ? " selected" : "") + ">20</option></select></label></section>" +
    '<section><div class="result-header"><h2>' + (search.results ? "Search results" : "Results") + "</h2><span>" + (search.results ? search.results.length + " chunks returned" : "Scores are returned by the vector database") + "</span></div>" + resultsArea + "</section></div>";
}
