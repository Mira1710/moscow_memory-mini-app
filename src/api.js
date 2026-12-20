const baseUrl = "/api/v1/mini-app"
let csrfToken = ""

export async function request(action = "", body = null) {
  const headers = { Accept: "application/json" }
  const options = {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    headers
  }

  if (body) {
    headers["X-CSRF-Token"] = csrfToken
    if (body instanceof FormData) {
      options.body = body
    } else {
      headers["Content-Type"] = "application/json"
      options.body = JSON.stringify(body)
    }
  }

  let response
  try {
    response = await fetch(action ? `${baseUrl}/${action}` : baseUrl, options)
  } catch {
    throw new Error("Не удалось связаться с сервером. Проверьте подключение и повторите попытку.")
  }

  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Сервер API недоступен. Попробуйте повторить загрузку.")
  }

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.errors?.join("\n") || "Не удалось выполнить действие.")
  }

  csrfToken = data.csrf_token || csrfToken
  return data
}
