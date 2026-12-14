import { escapeHTML, icon, pageHeading, prettyScore } from "../ui.js";

function renderMessage(message) {
  const user = message.role === "user";
  const avatar = user ? '<span class="message-avatar">Y</span>' : '<span class="message-avatar">' + icon("bot") + "</span>";
  let content = message.loading
    ? '<span class="loading"><span class="spinner"></span>Finding an answer…</span>'
    : escapeHTML(message.content || "");
  if (message.sources && message.sources.length) {
    content += '<div class="message-sources"><strong>Retrieved sources</strong>' + message.sources.map(function (source, index) {
      return '<div class="source-item"><p>' + escapeHTML(source.text || "") + '</p><small>Source ' + (index + 1) + " · " + escapeHTML(prettyScore(source.score)) + "</small></div>";
    }).join("") + "</div>";
  } else if (message.sourceError && !message.loading) {
    content += '<div class="message-sources"><strong>Sources unavailable</strong><div class="source-item"><small>The answer was returned, but the separate search request did not return source passages.</small></div></div>';
  }
  return '<div class="message ' + (user ? "user" : "assistant") + '">' + avatar + '<div class="message-body">' + content + "</div></div>";
}

export function renderChat(state) {
  const messages = state.chat.messages;
  const welcome = '<div class="chat-welcome"><h3>Ask your documents anything.</h3><p>Answers are generated from relevant indexed chunks. Try one of these to get started:</p><button class="suggestion" data-suggestion="Summarize the main points in my documents">Summarize the main points</button><button class="suggestion" data-suggestion="What are the key dates and milestones?">Find key dates and milestones</button></div>';
  return pageHeading("RAG ASSISTANT", "Ask documents", "Ask a question and get an answer grounded in your uploaded documents.") +
    '<div class="chat-layout"><section class="panel chat-panel"><div class="chat-heading"><span class="chat-heading-icon">' + icon("bot") + '</span><span><strong>Document assistant</strong><small>Answers based on your indexed content</small></span></div><div class="chat-log" id="chat-log">' + (messages.length ? messages.map(renderMessage).join("") : welcome) + '</div><form class="chat-compose" id="chat-form"><textarea class="chat-input" id="chat-query" rows="1" placeholder="Ask a question about your documents…" required' + (state.chat.loading ? " disabled" : "") + "></textarea><button class=\"button button-primary\" type=\"submit\"" + (state.chat.loading ? " disabled" : "") + ' aria-label="Send question">' + icon("send") + "<span>Ask</span></button></form><div class=\"chat-note\">Responses can be incorrect. Verify important details against the source documents.</div></section>" +
    '<aside class="chat-side"><article class="panel"><h3>Grounded answers</h3><p>The assistant retrieves relevant text chunks and uses them to generate a response. Retrieved passages are shown with each answer when available.</p></article><article class="panel"><h3>Retrieval settings</h3><p>Choose how many chunks to include for each question.</p><label class="limit-control" for="chat-limit">Chunks to retrieve<select id="chat-limit"><option value="3"' + (state.chat.limit === 3 ? " selected" : "") + '>3</option><option value="5"' + (state.chat.limit === 5 ? " selected" : "") + '>5</option><option value="10"' + (state.chat.limit === 10 ? " selected" : "") + ">10</option></select></label></article></aside></div>";
}
