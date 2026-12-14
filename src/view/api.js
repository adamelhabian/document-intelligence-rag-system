export function defaultApiBase() {
  if (window.location.protocol === "file:") {
    return "http://127.0.0.1:8000/api/v1";
  }

  if (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  ) {
    return "http://127.0.0.1:8000/api/v1";
  }

  return new URL("/api/v1", window.location.origin).href.replace(/\/$/, "");
}

export function normalizeApiBase(value) {
  const parsed = new URL(value.trim());
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("API URL must use HTTP or HTTPS.");
  }
  const path = parsed.pathname.replace(/\/+$/, "");
  parsed.pathname = /\/api\/v1$/i.test(path) ? path : path + "/api/v1";
  parsed.search = "";
  parsed.hash = "";
  return parsed.href.replace(/\/$/, "");
}

function errorMessage(payload, status) {
  if (payload && typeof payload === "object") {
    if (payload.message) return String(payload.message);
    if (payload.detail) {
      return typeof payload.detail === "string"
        ? payload.detail
        : JSON.stringify(payload.detail);
    }
    if (payload.signal) {
      return String(payload.signal).replace(/_/g, " ").toLowerCase();
    }
  }
  return "Request failed with status " + status + ".";
}

export async function request(apiBase, path, options) {
  const url = apiBase.replace(/\/$/, "") + path;
  const requestOptions = Object.assign({ method: "GET" }, options || {});
  requestOptions.headers = Object.assign({}, requestOptions.headers || {});
  if (requestOptions.body && !(requestOptions.body instanceof FormData)) {
    requestOptions.headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(url, requestOptions);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Could not reach " +
          url +
          ". Check the API URL, backend availability, and same-origin/CORS hosting.",
      );
    }
    throw error;
  }

  const responseText = await response.text();
  let payload = null;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch (error) {
      if (response.ok)
        throw new Error("The API returned an unreadable response.");
    }
  }
  if (!response.ok) {
    throw new Error(errorMessage(payload, response.status));
  }
  if (payload === null) {
    throw new Error("The API returned an empty response.");
  }
  return payload;
}
