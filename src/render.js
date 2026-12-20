export function petitionShareUrl(id) {
  const url = new URL(window.location.href)
  url.search = "?section=petitions"
  url.hash = `petition-${id}`
  return url.href
}

function setText(container, selector, text) {
  container.querySelector(selector).textContent = text || ""
}

function showImage(container, wrapperSelector, imageSelector, url, title) {
  if (!url) return

  const image = container.querySelector(imageSelector)
  image.src = url
  image.alt = title
  container.querySelector(wrapperSelector).hidden = false
}

export function renderWalk(data) {
  const container = document.querySelector("[data-stops]")
  const template = document.querySelector("[data-stop-template]")
  const stops = data.route.stops
  const completed = stops.filter(stop => data.completed_stops.includes(stop.key))

  document.querySelector("[data-stop-count]").textContent = `Остановок: ${stops.length}`
  document.querySelector("[data-progress-label]").textContent = `Пройдено ${completed.length} из ${stops.length}`

  const progress = document.querySelector("[data-progress]")
  progress.max = stops.length || 1
  progress.value = completed.length
  container.replaceChildren()

  if (stops.length === 0) {
    container.textContent = "Остановки пока не добавлены."
  }

  stops.forEach((stop, index) => {
    const card = template.content.cloneNode(true)
    const done = data.completed_stops.includes(stop.key)

    card.querySelector("article").id = stop.key
    setText(card, "[data-stop-number]", `Остановка ${String(index + 1).padStart(2, "0")}${done ? " / Пройдена" : ""}`)
    setText(card, "[data-stop-name]", stop.name)
    setText(card, "[data-stop-address]", stop.address)
    setText(card, "[data-stop-history]", stop.history)
    setText(card, "[data-stop-task]", stop.task)
    setText(card, "[data-stop-sources]", stop.sources)
    card.querySelector("[data-stop-sources]").hidden = !stop.sources
    card.querySelector("[data-stop-key]").value = stop.key
    card.querySelector("[data-complete-form]").hidden = done
    card.querySelector("[data-stop-done]").hidden = !done
    card.querySelector("[data-observation-link]").href = `?section=observations&stop_key=${encodeURIComponent(stop.key)}#new-observation`
    card.querySelector("[data-petition-link]").hidden = stop.key !== "tower"

    showImage(card, "[data-archive]", "[data-archive-image]", stop.archive_url, `${stop.name}: архивное фото`)
    showImage(card, "[data-current]", "[data-current-image]", stop.image_url, `${stop.name}: современный вид`)

    if (data.mode === "city" && stop.map_url) {
      const link = card.querySelector("[data-map-link]")
      link.href = stop.map_url
      link.hidden = false
    }

    container.append(card)
  })

  const summary = document.querySelector("[data-summary]")
  summary.hidden = !data.completed
  setText(summary, "[data-summary-text]", `Наблюдений в дневнике: ${data.observations.length}.`)

}

async function sharePetition(petition, card) {
  const message = document.querySelector("[data-share-status]")
  message.hidden = false

  if (navigator.share) {
    try {
      await navigator.share({ title: petition.title, url: petitionShareUrl(petition.id) })
      message.textContent = "Ссылка отправлена."
      return
    } catch (error) {
      if (error.name === "AbortError") {
        message.hidden = true
        return
      }
    }
  }

  try {
    await navigator.clipboard.writeText(petitionShareUrl(petition.id))
    message.textContent = "Ссылка скопирована. Отправьте её друзьям."
  } catch (error) {
    const field = card.querySelector("[data-share-url]")
    field.value = petitionShareUrl(petition.id)
    field.hidden = false
    field.focus()
    field.select()
    message.textContent = "Скопируйте ссылку и отправьте её друзьям."
  }
}

export function renderPetitions(data) {
  const container = document.querySelector("[data-petitions]")
  const template = document.querySelector("[data-petition-template]")
  container.replaceChildren()

  if (data.petitions.length === 0) {
    container.textContent = "Пока нет инициатив. Добавьте место, которое важно сохранить."
  }

  data.petitions.forEach(petition => {
    const fragment = template.content.cloneNode(true)
    const card = fragment.querySelector("article")
    card.id = `petition-${petition.id}`

    setText(card, "[data-petition-place]", petition.place_name)
    setText(card, "[data-petition-title]", petition.title)
    setText(card, "[data-petition-address]", petition.address)
    setText(card, "[data-petition-description]", petition.description)
    setText(card, "[data-petition-count]", String(petition.supporters_count + petition.demo_supporters_count))
    card.querySelector("[data-petition-id]").value = petition.id
    card.querySelector("[data-petition-sign-form]").hidden = petition.signed
    card.querySelector("[data-petition-signed]").hidden = !petition.signed

    if (petition.image_url) {
      const image = card.querySelector("[data-petition-image]")
      image.src = petition.image_url
      image.alt = petition.place_name
      image.hidden = false
    }

    if (petition.petition_url) {
      const link = card.querySelector("[data-petition-external]")
      link.href = petition.petition_url
      link.hidden = false
    }

    card.querySelector("[data-petition-share]").addEventListener("click", () => sharePetition(petition, card))
    container.append(fragment)
  })

}

export function renderObservations(data) {
  const container = document.querySelector("[data-observations]")
  const template = document.querySelector("[data-observation-template]")
  container.replaceChildren()

  if (data.observations.length === 0) {
    container.textContent = "В дневнике пока нет наблюдений. Добавьте первую заметку через форму выше."
    container.classList.add("empty")
    return
  }

  container.classList.remove("empty")

  data.observations.forEach(observation => {
    const card = template.content.cloneNode(true)
    const date = new Date(observation.created_at)

    setText(card, "[data-observation-date]", date.toLocaleString("ru-RU"))
    setText(card, "[data-observation-place]", observation.place_name)
    setText(card, "[data-observation-body]", observation.body)

    if (observation.photo_url) {
      const image = card.querySelector("[data-observation-photo]")
      image.src = observation.photo_url
      image.alt = `Наблюдение: ${observation.place_name}`
      image.hidden = false
    }

    container.append(card)
  })
}

