import "./styles.css"
import { request } from "./api.js"
import { renderWalk, renderPetitions, renderObservations } from "./render.js"

const sections = ["walks", "petitions", "observations"]
const status = document.querySelector("[data-api-status]")
const retry = document.querySelector("[data-api-retry]")
const message = document.querySelector("[data-message]")
let state = null
let loading = false
let saving = false

document.querySelector("[data-site-link]").href = __SITE_URL__

function currentSection() {
  const section = new URLSearchParams(window.location.search).get("section")
  return sections.includes(section) ? section : "walks"
}

function showMessage(text, error = false) {
  message.textContent = text
  message.hidden = !text
  message.dataset.error = String(error)
  message.setAttribute("role", error ? "alert" : "status")
  if (error) message.scrollIntoView({ block: "center" })
}

function render() {
  const section = currentSection()
  document.querySelectorAll("[data-section]").forEach(element => {
    element.hidden = element.dataset.section !== section
  })
  document.querySelectorAll("[data-section-link]").forEach(link => {
    if (link.dataset.sectionLink === section) {
      link.setAttribute("aria-current", "page")
    } else {
      link.removeAttribute("aria-current")
    }
  })

  if (!state) return

  document.querySelector("[data-route-title]").textContent = state.route.title
  document.querySelectorAll("[data-mode]").forEach(button => {
    const selected = button.dataset.mode === state.mode
    button.classList.toggle("selected", selected)
    button.setAttribute("aria-pressed", String(selected))
  })
  document.querySelector("[data-mode-description]").textContent = state.mode === "online"
    ? "Изучайте истории и фотографии из дома. Отмечайте остановки после знакомства с материалами."
    : "Проходите остановки по порядку и отмечайте посещённые места. Геолокация не используется. Здания можно осмотреть с улицы, а возможность входа нужно уточнять отдельно."

  if (section === "walks") renderWalk(state)
  if (section === "petitions") renderPetitions(state)
  if (section === "observations") {
    const select = document.querySelector("#observation-place")
    const selected = new URLSearchParams(window.location.search).get("stop_key") || select.value
    select.replaceChildren()
    state.route.stops.forEach(stop => select.add(new Option(stop.name, stop.key)))
    if (state.route.stops.some(stop => stop.key === selected)) select.value = selected
    document.querySelector("[data-request=observations] button").disabled = !state.route.stops.length
    renderObservations(state)
  }
}

function scrollToAnchor() {
  const id = window.location.hash.slice(1)
  if (id) document.getElementById(id)?.scrollIntoView()
}

async function loadData() {
  if (loading) return
  loading = true
  status.hidden = false
  status.textContent = "Загрузка данных…"
  retry.hidden = true

  try {
    state = await request()
    render()
    status.hidden = true
    scrollToAnchor()
  } catch (error) {
    status.textContent = error.message
    retry.hidden = false
  } finally {
    loading = false
  }
}

async function save(action, body, form = null) {
  if (!state) {
    showMessage("Дождитесь загрузки данных.", true)
    return
  }
  if (saving) return
  saving = true
  showMessage("")
  const buttons = [...document.querySelectorAll("button")].filter(button => !button.disabled)
  buttons.forEach(button => { button.disabled = true })

  try {
    if (action === "observations") {
      const photo = body.get("observation[photo]")
      if (photo?.size > 20 * 1024 * 1024) throw new Error("Фото должно быть не больше 20 МБ.")
      if (!photo?.size) body.delete("observation[photo]")
    }

    state = await request(action, body)
    if (action === "petitions") {
      form.reset()
      document.querySelector(".petition-form").open = false
      const url = new URL(window.location.href)
      url.hash = `petition-${state.created_id}`
      window.history.replaceState(null, "", url)
    }
    if (action === "observations") form.reset()
    render()
    showMessage(state.message)
    if (action === "petitions") scrollToAnchor()
  } catch (error) {
    showMessage(error.message, true)
  } finally {
    saving = false
    buttons.forEach(button => { button.disabled = false })
    if (state) render()
  }
}

document.addEventListener("submit", event => {
  const form = event.target.closest("form[data-request]")
  if (!form) return
  event.preventDefault()
  save(form.dataset.request, new FormData(form), form)
})

document.addEventListener("click", event => {
  const mode = event.target.closest("[data-mode]")
  if (mode) {
    save("mode", { mode: mode.dataset.mode })
    return
  }

  const link = event.target.closest("a[href]")
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target) return
  const url = new URL(link.href)
  if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || !url.searchParams.has("section")) return
  event.preventDefault()
  if (saving) return
  window.history.pushState(null, "", url)
  showMessage("")
  document.querySelector("[data-share-status]").hidden = true
  render()
  if (url.hash) scrollToAnchor()
  else window.scrollTo(0, 0)
})

window.addEventListener("popstate", () => {
  showMessage("")
  render()
  scrollToAnchor()
})
retry.addEventListener("click", loadData)
render()
loadData()
