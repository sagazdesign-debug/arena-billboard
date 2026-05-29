const DATA = window.ARENA_DATA || {};
const WHATSAPP_NUMBER = DATA.whatsappNumber || "5511999999999";

const dayFormatter = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });
const fullDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
});

const today = new Date();
today.setHours(0, 0, 0, 0);

const addDays = (offset) => {
  const date = new Date(today);
  date.setDate(today.getDate() + offset);
  return date;
};

const toKey = (date) => date.toISOString().slice(0, 10);
const getTeam = (key) => DATA.teams?.[key] || { name: key, short: key?.slice(0, 3) || "TBD" };
const getLeague = (match) =>
  DATA.leagues?.[match.leagueKey] || { name: match.league, short: match.badge, tone: "default" };
const translateCountry = (name) => DATA.countryNamesPt?.[name] || name;
const getCountryFlag = (name) => {
  const code = DATA.countryFlags?.[name];
  if (!code) return "";
  return code.includes("-") ? `https://flagcdn.io/${code}.svg` : `https://flagcdn.io/flags/4x3/${code}.svg`;
};

const days = Array.from({ length: 7 }, (_, index) => addDays(index));
const matches = (DATA.matches || []).map((match) => ({ ...match, date: toKey(addDays(match.offset || 0)) }));
let cupMatches = normalizeWorldCupMatches(DATA.worldCupFallbackMatches || []);

const state = {
  selectedDate: toKey(days[0]),
  sport: "all",
  sort: "recommended",
};

const cupStartDate = new Date("2026-06-11T12:00:00");
const cupEndDate = new Date("2026-07-19T23:59:59");
const cupBaseDate = today >= cupStartDate ? today : cupStartDate;
const cupDays = Array.from({ length: 7 }, (_, index) => {
  const date = new Date(cupBaseDate);
  date.setDate(cupBaseDate.getDate() + index);
  return date;
});

const cupState = {
  selectedDate: toKey(cupDays[0]),
};

const dayStrip = document.querySelector("#dayStrip");
const matchList = document.querySelector("#matchList");
const sportSelect = document.querySelector("#sportSelect");
const sortSelect = document.querySelector("#sortSelect");
const cupBoard = document.querySelector("#cupBoard");
const normalAgendaSection = document.querySelector("#agenda");
const modal = document.querySelector("#reservationModal");
const eventSelect = document.querySelector("#eventSelect");
const reservationForm = document.querySelector("#reservationForm");
const whatsappBand = document.querySelector("#whatsappBand");
const whatsappModal = document.querySelector("#whatsappModal");
const carouselSlides = [...document.querySelectorAll(".carousel-slide")];
const carouselDots = [...document.querySelectorAll("[data-carousel-dot]")];
const carouselPrev = document.querySelector("[data-carousel-prev]");
const carouselNext = document.querySelector("[data-carousel-next]");
let carouselIndex = 0;
let carouselTimer;
const siteFooter = document.querySelector(".site-footer");
const worldCupKicker = document.querySelector("#copa .kicker");
const worldCupHeading = document.querySelector("#copa h2");

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildWhatsAppMessage(context = "Reserva Arena Billboard") {
  const selectedEvent = eventSelect?.value || "Agenda esportiva";
  const text = `Olá, gostaria de fazer uma reserva na Arena Billboard. Evento: ${selectedEvent}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`${text} ${context}`)}`;
}

function setCarouselSlide(index) {
  if (!carouselSlides.length) return;
  carouselIndex = (index + carouselSlides.length) % carouselSlides.length;
  carouselSlides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === carouselIndex;
    slide.classList.toggle("active", isActive);
    const video = slide.querySelector("video");
    if (video && isActive) video.play().catch(() => {});
    if (video && !isActive) video.pause();
  });
  carouselDots.forEach((dot, dotIndex) => {
    dot.classList.toggle("active", dotIndex === carouselIndex);
  });
}

function restartCarouselTimer() {
  if (!carouselSlides.length) return;
  window.clearInterval(carouselTimer);
  carouselTimer = window.setInterval(() => {
    setCarouselSlide(carouselIndex + 1);
  }, 6500);
}

function initCarousel() {
  if (!carouselSlides.length) return;
  carouselPrev?.addEventListener("click", () => {
    setCarouselSlide(carouselIndex - 1);
    restartCarouselTimer();
  });
  carouselNext?.addEventListener("click", () => {
    setCarouselSlide(carouselIndex + 1);
    restartCarouselTimer();
  });
  carouselDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      setCarouselSlide(Number(dot.dataset.carouselDot));
      restartCarouselTimer();
    });
  });
  setCarouselSlide(0);
  restartCarouselTimer();
}

function enhanceFooter() {
  if (!siteFooter) return;
  siteFooter.innerHTML = `
    <div class="footer-brand">
      <img src="assets/arena-logo.png" alt="Arena Billboard" />
      <p>Sports Bar · Arena · Eventos · São Paulo</p>
    </div>
    <address>
      Av. Pompéia, 1425 - Pompeia, São Paulo - SP, 05023-000
      <a href="https://www.instagram.com/arenabilboard" target="_blank" rel="noreferrer">@arenabilboard</a>
    </address>
    <iframe
      class="footer-map"
      title="Mapa Arena Billboard"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
      src="https://www.google.com/maps?q=Av.%20Pomp%C3%A9ia%2C%201425%20-%20Pompeia%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2005023-000&output=embed"
    ></iframe>
    <a href="#top">Voltar ao topo</a>
  `;
}

function enhanceFooterV2() {
  if (!siteFooter) return;
  siteFooter.innerHTML = `
    <div class="footer-brand">
      <img src="assets/arena-logo.png" alt="Arena Billboard" />
    </div>
    <a class="footer-social" href="https://www.instagram.com/arenabilboard" target="_blank" rel="noreferrer" aria-label="Instagram Arena Billboard">
      <img src="assets/icons/instagram.png" alt="" />
    </a>
    <div class="footer-address">
      <strong>Endereço:</strong>
      <address>Av. Pompéia, 1425 - Pompeia, São Paulo - SP, 05023-000</address>
    </div>
    <iframe
      class="footer-map"
      title="Mapa Arena Billboard"
      loading="lazy"
      referrerpolicy="no-referrer-when-downgrade"
      src="https://www.google.com/maps?q=Av.%20Pomp%C3%A9ia%2C%201425%20-%20Pompeia%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2005023-000&output=embed"
    ></iframe>
    <a class="footer-top" href="#top" aria-label="Voltar ao topo">
      <img src="assets/icons/seta-topo.png" alt="" />
      <span>voltar<br />ao topo</span>
    </a>
  `;
}

function enhanceWorldCupCopy() {
  if (worldCupKicker) {
    worldCupKicker.textContent = "Destaque do mês";
  }
  if (worldCupHeading) {
    worldCupHeading.textContent = "Copa do Mundo 2026 na Arena Billboard.";
  }
}

function pauseNormalAgendaDuringWorldCup() {
  if (!normalAgendaSection) return;
  const isWorldCupWindow = today >= cupStartDate && today <= cupEndDate;
  normalAgendaSection.hidden = isWorldCupWindow;
}

function renderCupDays() {
  return `
    <div class="cup-day-strip" aria-label="Dias da agenda da Copa">
      ${cupDays
        .map((date, index) => {
          const isActive = toKey(date) === cupState.selectedDate;
          const label = index === 0 && today >= cupStartDate ? "Hoje" : dayFormatter.format(date).replace(".", "");
          return `
            <button
              class="cup-day-card ${isActive ? "active" : ""}"
              type="button"
              data-cup-date="${toKey(date)}"
              onclick="window.setCupDate('${toKey(date)}')"
            >
              <strong>${escapeHtml(label)}</strong>
              <span>${escapeHtml(dateFormatter.format(date).replace(".", ""))}</span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

function getCupMatchesForSelectedDate() {
  return cupMatches
    .filter((match) => match.dateKey === cupState.selectedDate)
    .sort((a, b) => a.kickoff - b.kickoff);
}

function renderCupMatchCard(match) {
  return `
    <article class="cup-match">
      <img class="cup-flag" src="${escapeHtml(match.flags[0])}" alt="${escapeHtml(match.home)}" loading="lazy" />
      <div>
        <strong>${escapeHtml(match.home)} x ${escapeHtml(match.away)}</strong>
        <span>${escapeHtml(match.stage)} · ${escapeHtml(match.date)}</span>
        <small class="cup-venue">${escapeHtml(match.venue || "Local a confirmar")}</small>
        ${renderCupProbability(match)}
      </div>
      <img class="cup-flag" src="${escapeHtml(match.flags[1])}" alt="${escapeHtml(match.away)}" loading="lazy" />
    </article>
  `;
}

function renderCupMatchCard(match) {
  return `
    <article class="cup-match">
      <div class="cup-fixture">
        <div class="cup-versus-row">
          <img class="cup-flag" src="${escapeHtml(match.flags[0])}" alt="${escapeHtml(match.home)}" loading="lazy" />
          <span class="cup-versus">X</span>
          <img class="cup-flag" src="${escapeHtml(match.flags[1])}" alt="${escapeHtml(match.away)}" loading="lazy" />
        </div>
        <strong>${escapeHtml(match.home)} x ${escapeHtml(match.away)}</strong>
        <span>${escapeHtml(match.stage)} · ${escapeHtml(match.date)}</span>
        <small class="cup-venue">${escapeHtml(match.venue || "Local a confirmar")}</small>
      </div>
      ${renderCupProbability(match)}
    </article>
  `;
}

function renderCupMatchList() {
  const selected = getCupMatchesForSelectedDate();
  if (!selected.length) {
    return `<div class="cup-empty-state">Nenhum jogo da Copa cadastrado para esta data.</div>`;
  }
  return selected.map(renderCupMatchCard).join("");
}

window.setCupDate = (dateKey) => {
  cupState.selectedDate = dateKey;
  renderCupBoard();
};

function renderDays() {
  dayStrip.innerHTML = days
    .map((date, index) => {
      const isActive = toKey(date) === state.selectedDate;
      const label = index === 0 ? "Hoje" : dayFormatter.format(date).replace(".", "");
      return `
        <button class="day-card ${isActive ? "active" : ""}" type="button" data-date="${toKey(date)}">
          <strong>${escapeHtml(label)}</strong>
          <span>${escapeHtml(dateFormatter.format(date).replace(".", ""))}</span>
        </button>
      `;
    })
    .join("");
}

function sortMatches(items) {
  const sorted = [...items];
  if (state.sort === "time") {
    sorted.sort((a, b) => a.time.localeCompare(b.time));
  }
  if (state.sort === "league") {
    sorted.sort((a, b) => a.league.localeCompare(b.league));
  }
  if (state.sort === "recommended") {
    sorted.sort((a, b) => a.priority - b.priority || a.time.localeCompare(b.time));
  }
  return sorted;
}

function renderTeamLogo(team, side) {
  const color = team.color || "#08111c";
  if (team.logo) {
    return `
      <span class="team-logo" style="--team-color: ${escapeHtml(color)}">
        <img src="${escapeHtml(team.logo)}" alt="${escapeHtml(team.name)}" loading="lazy" />
      </span>
    `;
  }

  return `
    <span class="team-logo team-logo-fallback ${side}" style="--team-color: ${escapeHtml(color)}">
      ${escapeHtml(team.short || team.name.slice(0, 3))}
    </span>
  `;
}

function renderLeagueBadge(match) {
  const league = getLeague(match);
  const logo = league.logo
    ? `<img class="league-logo" src="${escapeHtml(league.logo)}" alt="${escapeHtml(league.name)}" loading="lazy" />`
    : `<span class="league-symbol">${escapeHtml(league.short || match.badge)}</span>`;
  return `
    <div class="league-identity tone-${escapeHtml(league.tone || "default")}" aria-label="${escapeHtml(league.name)}">
      ${logo}
      <strong>${escapeHtml(league.name || match.league)}</strong>
    </div>
  `;
}

function getFavoriteLabel(match, home, away) {
  const favorite = match.probability?.favorite;
  if (favorite === "home") return home.name;
  if (favorite === "away") return away.name;
  return "Empate";
}

function renderProbability(match, home, away) {
  const probability = match.probability;
  if (!probability) {
    return `
      <div class="probability-panel compact">
        <span>Estatística</span>
        <strong>Em breve</strong>
      </div>
    `;
  }

  if (probability.type === "info") {
    return `
      <div class="probability-panel compact">
        <span>${escapeHtml(probability.label || "Informações")}</span>
        <strong>${escapeHtml(match.badge)}</strong>
        <small>${escapeHtml(probability.insight || "Dados em atualização.")}</small>
      </div>
    `;
  }

  const rows = [
    { label: home.name, value: probability.home, highlight: probability.favorite === "home" },
    probability.draw == null ? null : { label: "Empate", value: probability.draw, highlight: probability.favorite === "draw" },
    { label: away.name, value: probability.away, highlight: probability.favorite === "away" },
  ].filter(Boolean);

  return `
    <div class="probability-panel">
      <span>Probabilidades</span>
      <strong>${escapeHtml(getFavoriteLabel(match, home, away))}</strong>
      <em>${escapeHtml(probability.label || "Probabilidade")}</em>
      <div class="probability-bars">
        ${rows
          .map(
            (row) => `
              <div class="prob-row ${row.highlight ? "highlight" : ""}">
                <span>${escapeHtml(row.label)}</span>
                <div class="prob-track" aria-hidden="true">
                  <i style="width: ${Number(row.value) || 0}%"></i>
                </div>
                <b>${escapeHtml(row.value)}%</b>
              </div>
            `
          )
          .join("")}
      </div>
      <small>${escapeHtml(probability.insight || "Dados sujeitos a atualização.")}</small>
    </div>
  `;
}

function renderMatches() {
  const selected = matches.filter((match) => {
    const sameDate = match.date === state.selectedDate;
    const sameSport = state.sport === "all" || match.sport === state.sport;
    return sameDate && sameSport;
  });

  const sorted = sortMatches(selected);

  if (!sorted.length) {
    matchList.innerHTML = `<div class="empty-state">Nenhum jogo cadastrado para este filtro.</div>`;
    return;
  }

  matchList.innerHTML = sorted
    .map((match) => {
      const home = getTeam(match.homeTeam);
      const away = getTeam(match.awayTeam);
      const eventName = `${match.league}: ${home.name} x ${away.name}`;

      return `
        <article class="match-card">
          ${renderLeagueBadge(match)}
          <div class="time-block">
            <strong>${escapeHtml(match.time)}</strong>
            <span>${escapeHtml(match.league)}</span>
          </div>
          <div class="teams" aria-label="${escapeHtml(home.name)} contra ${escapeHtml(away.name)}">
            <div class="team">
              ${renderTeamLogo(home, "home")}
              <span>${escapeHtml(home.name)}</span>
            </div>
            <div class="versus">X</div>
            <div class="team">
              ${renderTeamLogo(away, "away")}
              <span>${escapeHtml(away.name)}</span>
            </div>
          </div>
          <div class="match-note">
            <strong>${escapeHtml(match.note)}</strong>
            <span>${escapeHtml(fullDateFormatter.format(new Date(`${match.date}T12:00:00`)))}</span>
          </div>
          ${renderProbability(match, home, away)}
          <button class="button button-secondary mini-reserve" type="button" data-event="${escapeHtml(eventName)}">
            Reservar
          </button>
        </article>
      `;
    })
    .join("");
}

function renderCupProbability(match) {
  const probability = match.probability || estimateWorldCupProbability(match);
  if (!probability) return "";
  const rows = [
    { label: match.home, value: probability.home, highlight: probability.favorite === "home" },
    { label: "Empate", value: probability.draw, highlight: probability.favorite === "draw" },
    { label: match.away, value: probability.away, highlight: probability.favorite === "away" },
  ];
  return `
    <div class="cup-probability" aria-label="Probabilidades do jogo">
      <span>Probabilidades</span>
      <div class="probability-bars">
        ${rows
          .map(
            (row) => `
              <div class="prob-row ${row.highlight ? "highlight" : ""}">
                <span>${escapeHtml(row.label)}</span>
                <div class="prob-track" aria-hidden="true">
                  <i style="width: ${Number(row.value) || 0}%"></i>
                </div>
                <b>${escapeHtml(row.value)}%</b>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function estimateWorldCupProbability(match) {
  const rating = {
    Brasil: 92,
    Argentina: 90,
    "França": 89,
    Espanha: 87,
    Alemanha: 85,
    Portugal: 84,
    Inglaterra: 84,
    Holanda: 82,
    Uruguai: 80,
    Marrocos: 78,
    "Estados Unidos": 76,
    "México": 76,
    "Escócia": 73,
    Haiti: 62,
    "Argélia": 72,
  };
  const homeRating = rating[match.home] || 74;
  const awayRating = rating[match.away] || 74;
  const diff = Math.max(-22, Math.min(22, homeRating - awayRating));
  const draw = Math.max(20, Math.min(31, Math.round(28 - Math.abs(diff) * 0.22)));
  const remaining = 100 - draw;
  const home = Math.max(18, Math.min(68, Math.round(remaining * (0.5 + diff / 80))));
  const away = 100 - draw - home;
  const favorite = home === away ? "draw" : home > away ? "home" : "away";
  return { home, draw, away, favorite };
}

function parseWorldCupKickoff(match) {
  const offsetMatch = String(match.time || "").match(/^(\d{1,2}):(\d{2})\s+UTC([+-]\d{1,2})$/);
  if (!offsetMatch) {
    return new Date(`${match.date}T12:00:00Z`);
  }
  const [, hour, minute, offset] = offsetMatch;
  const [year, month, day] = match.date.split("-").map(Number);
  const utcHour = Number(hour) - Number(offset);
  return new Date(Date.UTC(year, month - 1, day, utcHour, Number(minute)));
}

function formatWorldCupDate(match) {
  const kickoff = parseWorldCupKickoff(match);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  })
    .format(kickoff)
    .replace(".", "");
}

function translateWorldCupStage(group) {
  if (!group) return "Mata-mata";
  return group.replace("Group", "Grupo");
}

function normalizeWorldCupMatches(rawMatches) {
  return rawMatches
    .filter((match) => match.team1 && match.team2 && match.group)
    .map((match) => ({
      raw: match,
      time: formatWorldCupDate(match),
      date: formatWorldCupDate(match),
      home: translateCountry(match.team1),
      away: translateCountry(match.team2),
      flags: [getCountryFlag(match.team1), getCountryFlag(match.team2)],
      stage: translateWorldCupStage(match.group),
      venue: match.ground,
      sourceTeams: [match.team1, match.team2],
      dateKey: match.date,
      kickoff: parseWorldCupKickoff(match).getTime(),
    }));
}

function pickFeaturedWorldCupMatches(rawMatches) {
  const featured = DATA.worldCupFeaturedTeams || [];
  const groupMatches = rawMatches.filter((match) => match.group && match.team1 && match.team2);
  const scored = groupMatches
    .map((match) => {
      const teams = [match.team1, match.team2];
      const hasBrazil = teams.includes("Brazil");
      const priority = Math.min(
        ...teams.map((team) => {
          const index = featured.indexOf(team);
          return index === -1 ? 99 : index;
        })
      );
      return { match, score: hasBrazil ? -100 : priority, kickoff: parseWorldCupKickoff(match).getTime() };
    })
    .filter((item) => item.score < 99)
    .sort((a, b) => a.score - b.score || a.kickoff - b.kickoff);

  return normalizeWorldCupMatches(scored.slice(0, 4).map((item) => item.match));
}

function renderCupBoard() {
  cupBoard.innerHTML = `
    <div class="cup-agenda-heading">
      <p class="kicker">Agenda da Copa</p>
      <h3>Escolha o jogo. A Arena prepara a festa.</h3>
    </div>
    ${renderCupDays()}
    <div class="cup-match-list">
      ${renderCupMatchList()}
    </div>
  `;
}

async function loadWorldCupSchedule() {
  if (!DATA.worldCupApi?.url) return;
  try {
    const response = await fetch(DATA.worldCupApi.url, { cache: "no-store" });
    if (!response.ok) throw new Error(`World Cup API HTTP ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.matches)) return;
    cupMatches = normalizeWorldCupMatches(payload.matches);
    renderCupBoard();
    populateEvents();
  } catch (error) {
    console.info("Usando fallback local da Copa 2026.", error);
  }
}

function populateEvents() {
  const options = [
    ...matches.map((match) => {
      const home = getTeam(match.homeTeam);
      const away = getTeam(match.awayTeam);
      return {
        label: `${match.league}: ${home.name} x ${away.name} · ${match.time}`,
        value: `${match.league}: ${home.name} x ${away.name}`,
      };
    }),
    ...cupMatches.map((match) => ({
      label: `Copa 2026: ${match.home} x ${match.away} · ${match.date}`,
      value: `Copa 2026: ${match.home} x ${match.away}`,
    })),
    { label: "Evento corporativo ou festa privada", value: "Evento privado" },
  ];

  eventSelect.innerHTML = options
    .map((option) => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`)
    .join("");
}

function openModal(eventName) {
  if (eventName) {
    eventSelect.value = eventName;
  }
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  whatsappModal.href = buildWhatsAppMessage();
}

function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

dayStrip.addEventListener("click", (event) => {
  const button = event.target.closest("[data-date]");
  if (!button) return;
  state.selectedDate = button.dataset.date;
  renderDays();
  renderMatches();
});

cupBoard.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cup-date]");
  if (!button) return;
  cupState.selectedDate = button.dataset.cupDate;
  renderCupBoard();
});

sportSelect.addEventListener("change", (event) => {
  state.sport = event.target.value;
  renderMatches();
});

sortSelect.addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderMatches();
});

document.addEventListener("click", (event) => {
  const headerReserveLink = event.target.closest(".nav-reservas");
  if (headerReserveLink) {
    event.preventDefault();
    openModal();
    return;
  }

  const reserveButton = event.target.closest(".open-reservation, .mini-reserve");
  if (reserveButton) {
    openModal(reserveButton.dataset.event);
  }

  if (event.target.closest("[data-close-modal]")) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && modal.classList.contains("open")) {
    closeModal();
  }
});

document.querySelectorAll(".zone-card").forEach((card) => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".zone-card").forEach((item) => item.classList.remove("selected"));
    card.classList.add("selected");
  });
});

reservationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(reservationForm);
  const zone = data.get("zone");
  const guests = data.get("guests");
  const selectedEvent = data.get("event");
  const message = `Olá, gostaria de reservar ${zone} para ${guests} pessoas. Evento: ${selectedEvent}.`;
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank");
});

eventSelect.addEventListener("change", () => {
  whatsappModal.href = buildWhatsAppMessage();
});

whatsappBand.href = buildWhatsAppMessage("Contato direto pelo site.");
whatsappBand.setAttribute("aria-label", "Abrir WhatsApp");

initCarousel();
enhanceFooterV2();
enhanceWorldCupCopy();
pauseNormalAgendaDuringWorldCup();
renderDays();
renderMatches();
renderCupBoard();
populateEvents();
loadWorldCupSchedule();
