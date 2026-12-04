const configuredBackend = import.meta.env.VITE_BACKEND_URL?.trim().replace(/\/+$/, "");
let backendUnavailable = false;
const unavailableEndpoints = new Set();

const requestJson = async (url, options = {}, timeoutMs = 7000) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, data: await response.json() };
  } finally {
    clearTimeout(timeout);
  }
};

export async function fetchBackendJson(path, params = {}) {
  if (backendUnavailable || unavailableEndpoints.has(path)) return null;
  if (!configuredBackend) return null;

  try {
    const url = new URL(`${configuredBackend}/api/${path}`);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    });
    const result = await requestJson(url.toString());
    if (result.ok) return result.data;
    if (result.status === 429) {
      unavailableEndpoints.add(path);
      return { backendErrorStatus: 429 };
    }
    if (result.status >= 400) unavailableEndpoints.add(path);
    return null;
  } catch {
    backendUnavailable = true;
    return null;
  }
}

export async function fetchServerlessJson(path, params = {}) {
  const url = new URL(`/api/${path}`, window.location.origin);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  });
  const result = await requestJson(url.toString(), {}, 9000);
  if (!result.ok) {
    const error = new Error(`News service returned ${result.status}`);
    error.status = result.status;
    throw error;
  }
  return result.data;
}

