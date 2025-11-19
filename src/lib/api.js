export const API_URL = "http://localhost:4321";

export async function api(path, options = {}) {
  const url = `${API_URL}${path}`;

  const headers = {
    "Content-Type": "application/json",
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
  };

  const fetchOptions = {
    method: options.method || "GET",
    headers,
  };

  if (options.body) {
    fetchOptions.body = JSON.stringify(options.body);
  }

  let r;
  try {
    r = await fetch(url, fetchOptions);
  } catch (e) {
    return { error: "No hay conexión con el servidor" };
  }

  let data = null;
  try {
    data = await r.json();
  } catch (_) {}

  if (!r.ok) {
    return { error: data?.error || "Error en la API", status: r.status };
  }

  return data;
}
