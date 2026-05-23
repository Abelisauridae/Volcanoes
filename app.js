const data = window.VOLCANOES_OF_EARTH_ATLAS_DATA;

const ORDERED_VALUES = {
  status: ["Active", "Dormant", "Extinct"],
  tectonic_setting: ["Subduction zone", "Rift zone", "Intraplate", "Unknown"],
  eruption_style: [
    "Highly explosive",
    "Mixed explosive",
    "Effusive",
    "Hydrovolcanic",
    "Unclassified",
  ],
  elevation_bucket: [
    "4000+ m",
    "3000-3999 m",
    "2000-2999 m",
    "1000-1999 m",
    "0-999 m",
    "Below sea level",
    "Unknown",
  ],
  vei_bucket: ["VEI 6+", "VEI 4-5", "VEI 2-3", "VEI 0-1", "Unknown"],
  historical_bucket: [
    "Observed eruptions",
    "Holocene, not observed",
    "No confirmed Holocene eruptions",
    "Pleistocene only",
  ],
};

const DIMENSIONS = {
  tectonic_setting: {
    id: "tectonic_setting",
    label: "Tectonic setting",
    note:
      "The tectonic lens groups volcanoes by subduction, rift, and intraplate contexts so the globe reads like a structural map rather than just a point cloud.",
    legendLabel: "Colored by tectonic setting",
    colors: {
      "Subduction zone": "#ff8f4b",
      "Rift zone": "#62d2c1",
      Intraplate: "#f3c36c",
      Unknown: "#8ca1b3",
    },
  },
  eruption_style: {
    id: "eruption_style",
    label: "Eruption style",
    note:
      "This atlas derives eruption style from morphology, landform, and VEI profile so the whole catalog can be compared consistently, even where a single canonical style is not published.",
    legendLabel: "Colored by eruption style",
    colors: {
      "Highly explosive": "#f05133",
      "Mixed explosive": "#ffb15f",
      Effusive: "#62d2c1",
      Hydrovolcanic: "#74baff",
      Unclassified: "#8ca1b3",
    },
  },
  elevation_bucket: {
    id: "elevation_bucket",
    label: "Elevation",
    note:
      "Elevation reveals how much of volcanism lives at low island arcs and submerged seamount chains, not only among the famous high cones.",
    legendLabel: "Colored by elevation",
    colors: {
      "4000+ m": "#fff2c5",
      "3000-3999 m": "#ffcf7d",
      "2000-2999 m": "#ff9d5d",
      "1000-1999 m": "#7fc88d",
      "0-999 m": "#62d2c1",
      "Below sea level": "#4d82d8",
      Unknown: "#8ca1b3",
    },
  },
  vei_bucket: {
    id: "vei_bucket",
    label: "VEI",
    note:
      "VEI here is the maximum confirmed explosivity recorded in the Holocene eruption inventory for each volcano, so it behaves like a known upper bound rather than a full probability model.",
    legendLabel: "Colored by maximum VEI",
    colors: {
      "VEI 6+": "#d83a2f",
      "VEI 4-5": "#ff8f4b",
      "VEI 2-3": "#ffcf7d",
      "VEI 0-1": "#62d2c1",
      Unknown: "#8ca1b3",
    },
  },
  historical_bucket: {
    id: "historical_bucket",
    label: "Historical eruptions",
    note:
      "Observed eruptions are split from dated but unobserved Holocene activity, so you can separate written history from geologic recency.",
    legendLabel: "Colored by historical record",
    colors: {
      "Observed eruptions": "#ff8f4b",
      "Holocene, not observed": "#62d2c1",
      "No confirmed Holocene eruptions": "#c7aa71",
      "Pleistocene only": "#8ca1b3",
    },
  },
  status: {
    id: "status",
    label: "Status",
    note:
      "Status is atlas-derived: Active means observed or unrest Holocene systems, Dormant means other Holocene systems, and Extinct marks Pleistocene-only entries.",
    legendLabel: "Colored by atlas status",
    colors: {
      Active: "#f05133",
      Dormant: "#62d2c1",
      Extinct: "#8ca1b3",
    },
  },
};

const SORT_OPTIONS = [
  { id: "prominence", label: "Prominence", defaultDirection: "desc" },
  { id: "recent", label: "Most recent", defaultDirection: "desc" },
  { id: "vei", label: "Highest VEI", defaultDirection: "desc" },
  { id: "elevation", label: "Highest elevation", defaultDirection: "desc" },
  { id: "eruptions", label: "Most eruptions", defaultDirection: "desc" },
  { id: "name", label: "Name", defaultDirection: "asc" },
  { id: "country", label: "Country", defaultDirection: "asc" },
  { id: "status", label: "Status", defaultDirection: "asc" },
  { id: "tectonic", label: "Tectonic setting", defaultDirection: "asc" },
  { id: "type", label: "Volcano type", defaultDirection: "asc" },
];

const GLOBE_ZOOM_MIN = 0.74;
const GLOBE_ZOOM_MAX = 3.4;
const FOCUS_ZOOM = 1.45;

const refs = {
  heroSummary: document.querySelector("#hero-summary"),
  heroNote: document.querySelector("#hero-note"),
  heroStats: document.querySelector("#hero-stats"),
  searchInput: document.querySelector("#search-input"),
  browseSelect: document.querySelector("#browse-select"),
  facetSelect: document.querySelector("#facet-select"),
  sortSelect: document.querySelector("#sort-select"),
  rotateButton: document.querySelector("#rotate-button"),
  resetButton: document.querySelector("#reset-button"),
  browseHeading: document.querySelector("#browse-heading"),
  browseCaption: document.querySelector("#browse-caption"),
  facetList: document.querySelector("#facet-list"),
  atlasNoteCard: document.querySelector("#atlas-note-card"),
  resultsHeading: document.querySelector("#results-heading"),
  resultsCaption: document.querySelector("#results-caption"),
  globeHeading: document.querySelector("#globe-heading"),
  globeCaption: document.querySelector("#globe-caption"),
  globeStage: document.querySelector("#globe-stage"),
  globeCanvas: document.querySelector("#globe-canvas"),
  focusButton: document.querySelector("#focus-button"),
  zoomResetButton: document.querySelector("#zoom-reset-button"),
  legendRow: document.querySelector("#legend-row"),
  mapStage: document.querySelector("#map-stage"),
  mapCanvas: document.querySelector("#map-canvas"),
  listHeading: document.querySelector("#list-heading"),
  listCaption: document.querySelector("#list-caption"),
  resultsGrid: document.querySelector("#results-grid"),
  detailHeading: document.querySelector("#detail-heading"),
  detailContent: document.querySelector("#detail-content"),
  sourcesPanel: document.querySelector("#sources-panel"),
};

const volcanoes = data.volcanoes.map((volcano) => ({
  ...volcano,
  searchText: [
    volcano.name,
    volcano.country,
    volcano.region,
    volcano.subregion,
    volcano.primary_type,
    volcano.landform,
    volcano.tectonic_setting,
    volcano.tectonic_setting_full,
    volcano.major_rock_type,
    String(volcano.volcano_number),
  ]
    .join(" ")
    .toLowerCase(),
}));

const volcanoById = new Map(volcanoes.map((volcano) => [volcano.id, volcano]));

const state = {
  search: "",
  browse: "tectonic_setting",
  facet: "all",
  sort: "prominence",
  selectedId: data.metadata.default_selection_id,
  globeLon: 15,
  globeLat: 28,
  targetLon: 15,
  targetLat: 28,
  zoom: 1,
  sortDirection: "desc",
  autoRotate: true,
  drag: null,
  hoverGlobeId: null,
  globeHits: [],
  mapHits: [],
  scene: null,
  lastFrame: null,
  stars: [],
};

function initialize() {
  state.sortDirection = defaultSortDirection(state.sort);
  populateStaticControls();
  bindEvents();
  generateStars();
  ensureSelection();
  focusOnSelected(true);
  render();
  setupCanvasSizing();
  requestAnimationFrame(drawFrame);
}

function populateStaticControls() {
  refs.browseSelect.innerHTML = Object.values(DIMENSIONS)
    .map(
      (dimension) =>
        `<option value="${dimension.id}">${escapeHtml(dimension.label)}</option>`,
    )
    .join("");

  refs.sortSelect.innerHTML = SORT_OPTIONS.map(
    (option) => `<option value="${option.id}">${escapeHtml(option.label)}</option>`,
  ).join("");

  refs.browseSelect.value = state.browse;
  refs.sortSelect.value = state.sort;
  updateRotateButton();
}

function bindEvents() {
  refs.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    state.facet = "all";
    render();
  });

  refs.browseSelect.addEventListener("change", (event) => {
    state.browse = event.target.value;
    state.facet = "all";
    render();
  });

  refs.facetSelect.addEventListener("change", (event) => {
    state.facet = event.target.value;
    render();
  });

  refs.sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    state.sortDirection = defaultSortDirection(state.sort);
    render();
  });

  refs.rotateButton.addEventListener("click", () => {
    state.autoRotate = !state.autoRotate;
    updateRotateButton();
  });

  refs.resetButton.addEventListener("click", () => {
    resetAtlas();
  });

  refs.focusButton.addEventListener("click", () => {
    focusOnSelected(false);
  });

  refs.zoomResetButton.addEventListener("click", () => {
    state.zoom = 1;
  });

  refs.facetList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-facet]");
    if (!button) {
      return;
    }
    state.facet = button.dataset.facet;
    render();
  });

  refs.resultsGrid.addEventListener("click", (event) => {
    const sortButton = event.target.closest("[data-sort]");
    if (sortButton) {
      setSort(sortButton.dataset.sort, true);
      return;
    }

    const row = event.target.closest("[data-row-id]");
    if (row) {
      selectVolcano(row.dataset.rowId, true);
      return;
    }

    const card = event.target.closest("[data-id]");
    if (!card) {
      return;
    }
    selectVolcano(card.dataset.id, true);
  });

  bindGlobeCanvas();
  bindMapCanvas();
}

function bindGlobeCanvas() {
  refs.globeCanvas.addEventListener("pointerdown", (event) => {
    refs.globeCanvas.setPointerCapture?.(event.pointerId);
    refs.globeCanvas.classList.add("is-dragging");
    state.drag = {
      x: event.clientX,
      y: event.clientY,
      lon: state.globeLon,
      lat: state.globeLat,
      moved: false,
    };
    state.autoRotate = false;
    updateRotateButton();
  });

  refs.globeCanvas.addEventListener("pointermove", (event) => {
    if (state.drag) {
      const deltaX = event.clientX - state.drag.x;
      const deltaY = event.clientY - state.drag.y;
      if (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1) {
        state.drag.moved = true;
      }
      state.globeLon = normalizeLongitude(state.drag.lon - deltaX * 0.24 / state.zoom);
      state.globeLat = clamp(state.drag.lat + deltaY * 0.18 / state.zoom, -70, 70);
      state.targetLon = state.globeLon;
      state.targetLat = state.globeLat;
      return;
    }
    const point = getCanvasPoint(event, refs.globeCanvas);
    const hit = hitTest(state.globeHits, point.x, point.y, 22);
    state.hoverGlobeId = hit?.id || null;
    refs.globeCanvas.style.cursor = hit ? "pointer" : "grab";
  });

  const finishPointer = (event) => {
    if (!state.drag) {
      return;
    }
    const point = getCanvasPoint(event, refs.globeCanvas);
    const hit = hitTest(state.globeHits, point.x, point.y, 22);
    const shouldSelect = !state.drag.moved && hit?.id;
    state.drag = null;
    refs.globeCanvas.classList.remove("is-dragging");
    refs.globeCanvas.style.cursor = hit ? "pointer" : "grab";
    if (shouldSelect) {
      selectVolcano(hit.id, true);
    }
  };

  refs.globeCanvas.addEventListener("pointerup", finishPointer);
  refs.globeCanvas.addEventListener("pointercancel", finishPointer);
  refs.globeCanvas.addEventListener("pointerleave", () => {
    if (!state.drag) {
      state.hoverGlobeId = null;
      refs.globeCanvas.style.cursor = "grab";
    }
  });

  refs.globeCanvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      state.zoom = clamp(state.zoom - event.deltaY * 0.0014, GLOBE_ZOOM_MIN, GLOBE_ZOOM_MAX);
    },
    { passive: false },
  );
}

function bindMapCanvas() {
  refs.mapCanvas.addEventListener("click", (event) => {
    const point = getCanvasPoint(event, refs.mapCanvas);
    const hit = hitTest(state.mapHits, point.x, point.y, 16);
    if (hit?.id) {
      selectVolcano(hit.id, true);
    }
  });

  refs.mapCanvas.addEventListener("pointermove", (event) => {
    const point = getCanvasPoint(event, refs.mapCanvas);
    const hit = hitTest(state.mapHits, point.x, point.y, 16);
    refs.mapCanvas.style.cursor = hit ? "pointer" : "default";
  });
}

function setupCanvasSizing() {
  const resize = () => {
    resizeCanvas(refs.globeCanvas, refs.globeStage);
    resizeCanvas(refs.mapCanvas, refs.mapStage);
  };

  resize();

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resize);
    observer.observe(refs.globeStage);
    observer.observe(refs.mapStage);
  } else {
    window.addEventListener("resize", resize);
  }
}

function resizeCanvas(canvas, stage) {
  const rect = stage.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(100, Math.round(rect.width * dpr));
  const height = Math.max(100, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

function ensureSelection() {
  if (!volcanoById.has(state.selectedId)) {
    state.selectedId = volcanoes[0]?.id || null;
  }
}

function resetAtlas() {
  state.search = "";
  state.browse = "tectonic_setting";
  state.facet = "all";
  state.sort = "prominence";
  state.sortDirection = defaultSortDirection("prominence");
  state.autoRotate = true;
  state.zoom = 1;
  refs.searchInput.value = "";
  refs.browseSelect.value = state.browse;
  refs.sortSelect.value = state.sort;
  ensureSelection();
  focusOnSelected(true);
  render();
}

function updateRotateButton() {
  refs.rotateButton.textContent = state.autoRotate ? "Pause rotation" : "Resume rotation";
}

function selectVolcano(id, focus) {
  if (!volcanoById.has(id)) {
    return;
  }
  state.selectedId = id;
  render();
  if (focus) {
    focusOnSelected(false);
  }
}

function setSort(sortId, allowToggle) {
  if (state.sort === sortId && allowToggle) {
    state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
  } else {
    state.sort = sortId;
    state.sortDirection = defaultSortDirection(sortId);
  }
  render();
}

function focusOnSelected(immediate) {
  const volcano = volcanoById.get(state.selectedId);
  if (!volcano) {
    return;
  }
  if (!immediate) {
    state.autoRotate = false;
    updateRotateButton();
  }
  state.targetLon = normalizeLongitude(volcano.longitude);
  state.targetLat = clamp(volcano.latitude, -68, 68);
  if (!immediate) {
    state.zoom = Math.max(state.zoom, FOCUS_ZOOM);
  }
  if (immediate) {
    state.globeLon = state.targetLon;
    state.globeLat = state.targetLat;
  }
}

function buildViewModel() {
  const searchFiltered = volcanoes.filter((volcano) => matchesSearch(volcano));
  const facetOptions = buildFacetOptions(searchFiltered);
  if (state.facet !== "all" && !facetOptions.some((option) => option.value === state.facet)) {
    state.facet = "all";
  }
  const facetFiltered = searchFiltered.filter((volcano) => matchesFacet(volcano));
  const sorted = sortVolcanoes(facetFiltered);

  if (!sorted.some((volcano) => volcano.id === state.selectedId) && sorted.length) {
    state.selectedId = sorted[0].id;
  } else if (!state.selectedId && searchFiltered.length) {
    state.selectedId = searchFiltered[0].id;
  }

  const selected = volcanoById.get(state.selectedId) || sorted[0] || searchFiltered[0] || null;

  return {
    all: volcanoes,
    searchFiltered,
    facetFiltered,
    sorted,
    facetOptions,
    selected,
    dimension: DIMENSIONS[state.browse],
  };
}

function matchesSearch(volcano) {
  return !state.search || volcano.searchText.includes(state.search);
}

function matchesFacet(volcano) {
  if (state.facet === "all") {
    return true;
  }
  return volcano[state.browse] === state.facet;
}

function buildFacetOptions(records) {
  const counts = new Map();
  for (const value of ORDERED_VALUES[state.browse] || []) {
    counts.set(value, 0);
  }
  for (const volcano of records) {
    const value = volcano[state.browse];
    counts.set(value, (counts.get(value) || 0) + 1);
  }

  const ordered = [...counts.entries()]
    .filter(([, count]) => count > 0)
    .sort((left, right) => compareFacetValues(state.browse, left[0], right[0], left[1], right[1]))
    .map(([value, count]) => ({ value, count }));

  return [{ value: "all", count: records.length }, ...ordered];
}

function compareFacetValues(field, leftValue, rightValue, leftCount, rightCount) {
  const ordered = ORDERED_VALUES[field];
  if (ordered) {
    const leftIndex = ordered.indexOf(leftValue);
    const rightIndex = ordered.indexOf(rightValue);
    if (leftIndex !== -1 || rightIndex !== -1) {
      return (leftIndex === -1 ? 999 : leftIndex) - (rightIndex === -1 ? 999 : rightIndex);
    }
  }
  return rightCount - leftCount || String(leftValue).localeCompare(String(rightValue));
}

function sortVolcanoes(records) {
  const list = [...records];
  list.sort((left, right) => {
    const direction = state.sortDirection === "asc" ? 1 : -1;
    let comparison = 0;

    if (state.sort === "recent") {
      comparison = compareNumbers(left.last_eruption_year, right.last_eruption_year, direction);
    } else if (state.sort === "vei") {
      comparison = compareNumbers(left.max_vei, right.max_vei, direction);
    } else if (state.sort === "elevation") {
      comparison = compareNumbers(left.elevation_m, right.elevation_m, direction);
    } else if (state.sort === "eruptions") {
      comparison = compareNumbers(left.confirmed_eruptions, right.confirmed_eruptions, direction);
    } else if (state.sort === "country") {
      comparison = compareText(left.country, right.country, direction);
    } else if (state.sort === "status") {
      comparison = compareOrderedValue(left.status, right.status, ORDERED_VALUES.status, direction);
    } else if (state.sort === "tectonic") {
      comparison = compareOrderedValue(
        left.tectonic_setting,
        right.tectonic_setting,
        ORDERED_VALUES.tectonic_setting,
        direction,
      );
    } else if (state.sort === "type") {
      comparison = compareText(left.primary_type, right.primary_type, direction);
    } else if (state.sort === "name") {
      comparison = compareText(left.name, right.name, direction);
    } else {
      comparison = compareNumbers(left.prominence_score, right.prominence_score, direction);
    }

    if (comparison !== 0) {
      return comparison;
    }

    return (
      compareNumbers(right.prominence_score, left.prominence_score, 1) ||
      compareText(left.name, right.name, 1)
    );
  });
  return list;
}

function render() {
  const view = buildViewModel();
  state.scene = view;

  refs.browseSelect.value = state.browse;
  refs.sortSelect.value = state.sort;

  renderHero(view);
  renderControls(view);
  renderBrowsePanel(view);
  renderResults(view);
  renderDetail(view.selected);
  renderSources();
}

function renderHero(view) {
  const filteredActive = view.facetFiltered.filter((volcano) => volcano.status === "Active").length;
  const filteredObserved = view.facetFiltered.filter(
    (volcano) => volcano.historical_bucket === "Observed eruptions",
  ).length;
  const filteredHighVei = view.facetFiltered.filter((volcano) => (volcano.max_vei || 0) >= 6).length;
  const selectionText =
    state.facet === "all"
      ? `Browsing ${view.dimension.label.toLowerCase()} across the full atlas.`
      : `Current facet: ${state.facet}.`;

  refs.heroSummary.textContent =
    `A map-first atlas of ${formatInteger(data.metadata.counts.volcanoes_total)} volcanoes ` +
    `built from Smithsonian Global Volcanism Program inventories and eruption records. ` +
    `Switch the browse lens to recolor the globe by tectonic setting, eruption style, elevation, VEI, historical eruptions, or atlas-derived status. ${selectionText}`;

  refs.heroNote.innerHTML = [
    `${formatInteger(data.metadata.counts.holocene_total)} Holocene volcanoes`,
    `${formatInteger(data.metadata.counts.pleistocene_total)} Pleistocene volcanoes`,
    `${formatInteger(data.metadata.counts.eruption_records_total)} eruption records`,
    `Snapshot ${formatSnapshotDate(data.metadata.snapshot_utc)}`,
  ]
    .map((item) => `<span>${escapeHtml(item)}</span>`)
    .join("");

  refs.heroStats.innerHTML = [
    {
      value: formatInteger(view.facetFiltered.length),
      label: state.facet === "all" ? "Visible in the current lens" : `Visible in ${state.facet}`,
    },
    { value: formatInteger(filteredActive), label: "Active volcanoes in view" },
    { value: formatInteger(filteredObserved), label: "With observed eruptions in view" },
    { value: formatInteger(filteredHighVei), label: "With VEI 6+ maxima in view" },
  ]
    .map(
      (stat) => `
        <div class="stat-chip">
          <strong>${escapeHtml(stat.value)}</strong>
          <span>${escapeHtml(stat.label)}</span>
        </div>
      `,
    )
    .join("");
}

function renderControls(view) {
  refs.facetSelect.innerHTML = view.facetOptions
    .map((option) => {
      const label = option.value === "all" ? "All values" : option.value;
      return `<option value="${escapeHtml(option.value)}">${escapeHtml(label)} (${formatInteger(
        option.count,
      )})</option>`;
    })
    .join("");
  refs.facetSelect.value = state.facet;
}

function renderBrowsePanel(view) {
  refs.browseHeading.textContent = view.dimension.label;
  refs.browseCaption.textContent =
    `${formatInteger(view.searchFiltered.length)} volcanoes match the current search. ` +
    `Choose a facet to brighten that slice on both the globe and the flat map.`;

  refs.facetList.innerHTML = view.facetOptions
    .map((option) => {
      const label = option.value === "all" ? "All values" : option.value;
      const subtitle =
        option.value === "all"
          ? "Reset to the full searched atlas"
          : option.count === 1
            ? "1 volcano"
            : `${formatInteger(option.count)} volcanoes`;
      const swatch = option.value === "all" ? "#d7e4ee" : colorForFacet(view.dimension.id, option.value);
      return `
        <button
          class="facet-button ${state.facet === option.value ? "is-active" : ""}"
          type="button"
          data-facet="${escapeHtml(option.value)}"
        >
          <span class="facet-swatch" style="background:${swatch}"></span>
          <span class="facet-meta">
            <strong>${escapeHtml(label)}</strong>
            <span>${escapeHtml(subtitle)}</span>
          </span>
          <span class="facet-count">${formatInteger(option.count)}</span>
        </button>
      `;
    })
    .join("");

  refs.atlasNoteCard.innerHTML = `<p>${escapeHtml(view.dimension.note)}</p>`;
}

function renderResults(view) {
  refs.resultsHeading.textContent =
    state.facet === "all"
      ? `${formatInteger(view.facetFiltered.length)} volcanoes in view`
      : `${formatInteger(view.facetFiltered.length)} volcanoes in ${state.facet}`;

  refs.resultsCaption.textContent =
    state.facet === "all"
      ? `All volcanoes matching the search stay bright, while non-matching systems fade into context.`
      : `${state.facet} is emphasized on the globe and the flat map. The rest of the planet stays visible as context.`;

  refs.globeHeading.textContent = `${view.dimension.label} globe`;
  refs.globeCaption.textContent =
    `Front-side volcanoes are bright. Back-side volcanoes stay visible as dim embers so the whole catalog remains legible in the 3D view.`;

  refs.legendRow.innerHTML = view.facetOptions
    .filter((option) => option.value !== "all")
    .map(
      (option) => `
        <span class="legend-chip">
          <i style="background:${colorForFacet(view.dimension.id, option.value)}"></i>
          ${escapeHtml(option.value)}
        </span>
      `,
    )
    .join("");

  refs.listHeading.textContent = `Sortable volcano list`;
  refs.listCaption.textContent =
    `${formatInteger(view.sorted.length)} rows shown, sorted by ${sortLabel(state.sort)} ${sortDirectionLabel(
      state.sortDirection,
    )}. Click any header to re-sort.`;

  refs.resultsGrid.innerHTML = view.sorted.length
    ? renderResultsTable(view.sorted, view.dimension.id)
    : `<div class="empty-state">No volcanoes match the current search and facet combination.</div>`;
}

function renderResultsTable(volcanoesToRender, dimensionId) {
  return `
    <div class="table-shell">
      <table class="sortable-table">
        <thead>
          <tr>
            <th class="swatch-column" aria-hidden="true"></th>
            ${renderSortHeader("name", "Volcano")}
            ${renderSortHeader("country", "Country")}
            ${renderSortHeader("status", "Status")}
            ${renderSortHeader("tectonic", "Tectonic")}
            ${renderSortHeader("type", "Type")}
            ${renderSortHeader("elevation", "Elevation")}
            ${renderSortHeader("recent", "Last eruption")}
            ${renderSortHeader("vei", "Max VEI")}
            ${renderSortHeader("eruptions", "Eruptions")}
          </tr>
        </thead>
        <tbody>
          ${volcanoesToRender
            .map((volcano) => renderResultsRow(volcano, dimensionId, volcano.id === state.selectedId))
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderSortHeader(sortId, label) {
  const active = state.sort === sortId;
  const indicator = active ? (state.sortDirection === "asc" ? "↑" : "↓") : "↕";
  return `
    <th scope="col">
      <button class="sort-button ${active ? "is-active" : ""}" type="button" data-sort="${escapeHtml(sortId)}">
        <span>${escapeHtml(label)}</span>
        <span class="sort-indicator" aria-hidden="true">${indicator}</span>
      </button>
    </th>
  `;
}

function renderResultsRow(volcano, dimensionId, active) {
  return `
    <tr class="${active ? "is-active" : ""}" data-row-id="${escapeHtml(volcano.id)}">
      <td class="swatch-column">
        <span class="table-swatch" style="background:${colorForFacet(dimensionId, volcano[dimensionId])}"></span>
      </td>
      <td>
        <strong>${escapeHtml(volcano.name)}</strong>
        <span class="table-subline">${escapeHtml(volcano.region || volcano.subregion || "Unknown region")}</span>
      </td>
      <td>${escapeHtml(volcano.country || "Unknown")}</td>
      <td>${escapeHtml(volcano.status)}</td>
      <td>${escapeHtml(volcano.tectonic_setting)}</td>
      <td>${escapeHtml(volcano.primary_type)}</td>
      <td>${escapeHtml(formatElevation(volcano.elevation_m))}</td>
      <td>${escapeHtml(formatYear(volcano.last_eruption_year))}</td>
      <td>${escapeHtml(formatVei(volcano.max_vei))}</td>
      <td>${escapeHtml(formatInteger(volcano.confirmed_eruptions))}</td>
    </tr>
  `;
}

function renderResultCard(volcano, active) {
  return `
    <article class="result-card ${active ? "is-active" : ""}" data-id="${escapeHtml(volcano.id)}">
      <div class="card-topline">
        <span class="meta-pill">${escapeHtml(volcano.status)}</span>
        <span class="meta-pill">${escapeHtml(volcano.tectonic_setting)}</span>
      </div>
      <h3>${escapeHtml(volcano.name)}</h3>
      <p class="result-subtitle">${escapeHtml(
        [volcano.country, volcano.primary_type].filter(Boolean).join(" • "),
      )}</p>
      <div class="pill-row">
        <span class="chip">${escapeHtml(volcano.eruption_style)}</span>
        <span class="chip">${escapeHtml(volcano.vei_bucket)}</span>
        <span class="chip">${escapeHtml(volcano.historical_bucket)}</span>
      </div>
      <dl class="metrics-grid">
        <div>
          <dt>Elevation</dt>
          <dd>${escapeHtml(formatElevation(volcano.elevation_m))}</dd>
        </div>
        <div>
          <dt>Last eruption</dt>
          <dd>${escapeHtml(formatYear(volcano.last_eruption_year))}</dd>
        </div>
        <div>
          <dt>Confirmed eruptions</dt>
          <dd>${escapeHtml(formatInteger(volcano.confirmed_eruptions))}</dd>
        </div>
        <div>
          <dt>Max VEI</dt>
          <dd>${escapeHtml(formatVei(volcano.max_vei))}</dd>
        </div>
      </dl>
    </article>
  `;
}

function renderDetail(volcano) {
  if (!volcano) {
    refs.detailHeading.textContent = "Choose a volcano";
    refs.detailContent.innerHTML = `<div class="empty-state">Select a volcano from the globe, flat map, or results list.</div>`;
    return;
  }

  refs.detailHeading.textContent = volcano.name;

  const gvpUrl = `https://volcano.si.edu/volcano.cfm?vn=${volcano.volcano_number}`;
  const photo = volcano.photo?.url
    ? `<img class="detail-photo" src="${escapeAttribute(volcano.photo.url)}" alt="${escapeAttribute(
        volcano.name,
      )}" />`
    : `<div class="detail-photo"></div>`;

  refs.detailContent.innerHTML = `
    <section class="detail-card detail-hero">
      ${photo}
      <div class="detail-pills" style="margin-top:14px;">
        <span class="detail-pill">${escapeHtml(volcano.status)}</span>
        <span class="detail-pill">${escapeHtml(volcano.tectonic_setting_full || volcano.tectonic_setting)}</span>
        <span class="detail-pill">${escapeHtml(volcano.eruption_style)}</span>
      </div>
      <p class="detail-copy">${escapeHtml(
        volcano.geological_summary || "No summary is available in the current build.",
      )}</p>
      ${
        volcano.photo?.credit || volcano.photo?.caption
          ? `<p class="detail-photo-credit">${escapeHtml(
              [volcano.photo.caption, volcano.photo.credit].filter(Boolean).join(" "),
            )}</p>`
          : ""
      }
    </section>

    <section class="detail-card">
      <p class="panel-label">Quick Facts</p>
      <dl class="fact-list">
        ${factLine("Country", volcano.country || "Unknown")}
        ${factLine("Region", [volcano.region, volcano.subregion].filter(Boolean).join(" • ") || "Unknown")}
        ${factLine("Primary Type", volcano.primary_type)}
        ${factLine("Landform", volcano.landform)}
        ${factLine("Elevation", formatElevation(volcano.elevation_m))}
        ${factLine("Last Eruption", formatYear(volcano.last_eruption_year))}
        ${factLine("Confirmed Eruptions", formatInteger(volcano.confirmed_eruptions))}
        ${factLine("Observed Eruptions", formatInteger(volcano.observed_eruptions))}
        ${factLine("Maximum VEI", formatVei(volcano.max_vei))}
        ${factLine("Dominant Rock Type", volcano.major_rock_type)}
      </dl>
      <div class="source-chips" style="margin-top:14px;">
        <a class="chip source-chip" href="${escapeAttribute(gvpUrl)}" target="_blank" rel="noreferrer">GVP profile</a>
      </div>
    </section>

    <section class="detail-card">
      <p class="panel-label">Eruption Highlights</p>
      ${
        volcano.eruption_highlights.length
          ? `
            <div class="timeline-list">
              ${volcano.eruption_highlights.map(renderTimelineItem).join("")}
            </div>
          `
          : `<div class="empty-state">No confirmed Holocene eruptions are attached to this volcano in the current build.</div>`
      }
    </section>
  `;
}

function renderTimelineItem(item) {
  const details = [
    item.area || null,
    item.method || null,
    item.vei != null ? `VEI ${item.vei}` : null,
  ]
    .filter(Boolean)
    .join(" • ");

  return `
    <div class="timeline-item">
      <strong>${escapeHtml(formatYearRange(item.year, item.end_year))}</strong>
      <span>${escapeHtml(details || item.activity_type || "Confirmed eruption")}</span>
    </div>
  `;
}

function renderSources() {
  refs.sourcesPanel.innerHTML = `
    <div class="panel-heading">
      <div>
        <p class="panel-label">Data Stack</p>
        <h2>Public datasets behind this atlas</h2>
      </div>
    </div>
    <p class="sources-intro">
      Snapshot date: ${escapeHtml(formatSnapshotDate(data.metadata.snapshot_utc))}. The atlas uses the Smithsonian Global Volcanism Program for volcano and eruption inventories, then layers Natural Earth land polygons for geographic context.
    </p>
    <div class="sources-grid">
      ${data.metadata.sources
        .map(
          (source) => `
            <article class="dataset-card">
              <strong>${escapeHtml(source.title)}</strong>
              <p>${escapeHtml(source.role)}</p>
              <p><a href="${escapeAttribute(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(
                source.url,
              )}</a></p>
            </article>
          `,
        )
        .join("")}
    </div>
  `;
}

function drawFrame(now) {
  if (!state.scene) {
    requestAnimationFrame(drawFrame);
    return;
  }

  if (state.lastFrame == null) {
    state.lastFrame = now;
  }
  const delta = Math.min(48, now - state.lastFrame);
  state.lastFrame = now;

  if (!state.drag) {
    if (state.autoRotate) {
      state.targetLon = normalizeLongitude(state.targetLon + delta * 0.009);
    }
    state.globeLon = approachAngle(state.globeLon, state.targetLon, 0.08);
    state.globeLat = approach(state.globeLat, state.targetLat, 0.08);
  }

  drawGlobe(state.scene, now);
  drawFlatMap(state.scene);
  requestAnimationFrame(drawFrame);
}

function drawGlobe(view, now) {
  resizeCanvas(refs.globeCanvas, refs.globeStage);
  const ctx = refs.globeCanvas.getContext("2d");
  const width = refs.globeCanvas.width;
  const height = refs.globeCanvas.height;
  const centerX = width * 0.5;
  const centerY = height * 0.5;
  const radius = Math.min(width, height) * 0.335 * state.zoom;

  ctx.clearRect(0, 0, width, height);
  drawGlobeBackdrop(ctx, width, height, now);

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
  ctx.beginPath();
  ctx.ellipse(centerX, centerY + radius * 1.08, radius * 0.82, radius * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const atmosphere = ctx.createRadialGradient(centerX, centerY, radius * 0.56, centerX, centerY, radius * 1.16);
  atmosphere.addColorStop(0, "rgba(89, 171, 255, 0)");
  atmosphere.addColorStop(0.74, "rgba(89, 171, 255, 0.05)");
  atmosphere.addColorStop(1, "rgba(89, 171, 255, 0.16)");
  ctx.fillStyle = atmosphere;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 1.16, 0, Math.PI * 2);
  ctx.fill();

  const ocean = ctx.createRadialGradient(
    centerX - radius * 0.34,
    centerY - radius * 0.38,
    radius * 0.12,
    centerX,
    centerY,
    radius,
  );
  ocean.addColorStop(0, "#3d93d7");
  ocean.addColorStop(0.58, "#17639b");
  ocean.addColorStop(1, "#0a2745");
  ctx.fillStyle = ocean;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.clip();

  drawGraticule(ctx, centerX, centerY, radius);
  drawGlobeLandOutlines(ctx, centerX, centerY, radius);
  drawGlobePoints(ctx, view, centerX, centerY, radius);

  const shade = ctx.createLinearGradient(centerX + radius * 0.3, centerY - radius * 0.2, centerX - radius, centerY + radius * 0.6);
  shade.addColorStop(0, "rgba(255, 255, 255, 0.02)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.34)");
  ctx.fillStyle = shade;
  ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
  ctx.restore();

  ctx.strokeStyle = "rgba(221, 243, 255, 0.18)";
  ctx.lineWidth = Math.max(1.2, width * 0.0012);
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();

  drawSelectedGlobeLabel(ctx, view.selected, centerX, centerY, radius);
}

function drawGlobeBackdrop(ctx, width, height, now) {
  ctx.fillStyle = "#040a10";
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.32, height * 0.24, 0, width * 0.32, height * 0.24, width * 0.54);
  glow.addColorStop(0, "rgba(98, 210, 193, 0.09)");
  glow.addColorStop(1, "rgba(4, 10, 16, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  for (const star of state.stars) {
    const twinkle = 0.78 + 0.22 * Math.sin(now * 0.001 * star.twinkle + star.offset);
    ctx.fillStyle = `rgba(255,255,255,${star.alpha * twinkle})`;
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.radius * (window.devicePixelRatio || 1), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGraticule(ctx, centerX, centerY, radius) {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
  ctx.lineWidth = Math.max(0.8, radius * 0.004);
  for (let latitude = -60; latitude <= 60; latitude += 30) {
    drawProjectedLine(
      ctx,
      centerX,
      centerY,
      radius,
      Array.from({ length: 121 }, (_, index) => [index * 3 - 180, latitude]),
    );
  }
  for (let longitude = -150; longitude <= 180; longitude += 30) {
    drawProjectedLine(
      ctx,
      centerX,
      centerY,
      radius,
      Array.from({ length: 101 }, (_, index) => [longitude, index * 1.8 - 90]),
    );
  }
}

function drawGlobeLandOutlines(ctx, centerX, centerY, radius) {
  ctx.strokeStyle = "rgba(238, 226, 196, 0.28)";
  ctx.lineWidth = Math.max(0.9, radius * 0.005);
  for (const ring of data.land_rings) {
    drawProjectedLine(ctx, centerX, centerY, radius, ring);
  }
}

function drawProjectedLine(ctx, centerX, centerY, radius, points) {
  let open = false;
  ctx.beginPath();
  for (const [longitude, latitude] of points) {
    const projected = projectOrthographic(latitude, longitude, centerX, centerY, radius);
    if (projected.visible) {
      if (!open) {
        ctx.moveTo(projected.x, projected.y);
        open = true;
      } else {
        ctx.lineTo(projected.x, projected.y);
      }
    } else {
      open = false;
    }
  }
  ctx.stroke();
}

function drawGlobePoints(ctx, view, centerX, centerY, radius) {
  const focusIds = new Set(view.facetFiltered.map((volcano) => volcano.id));
  const points = [];

  for (const volcano of view.all) {
    const projected = projectOrthographic(volcano.latitude, volcano.longitude, centerX, centerY, radius);
    const matches = focusIds.has(volcano.id);
    const selected = volcano.id === state.selectedId;
    const hovered = volcano.id === state.hoverGlobeId;
    const color = colorForFacet(view.dimension.id, volcano[view.dimension.id]);
    points.push({
      id: volcano.id,
      x: projected.x,
      y: projected.y,
      visible: projected.visible,
      depth: projected.depth,
      radius: markerRadius(volcano, selected || hovered),
      color,
      matches,
      selected,
      hovered,
      volcano,
    });
  }

  points.sort((left, right) => left.depth - right.depth);
  state.globeHits = [];

  for (const point of points) {
    const alpha = point.selected
      ? 1
      : point.matches
        ? point.visible
          ? 0.94
          : 0.18
        : point.visible
          ? 0.12
          : 0.04;
    const radius = point.visible ? point.radius : point.radius * 0.7;
    ctx.fillStyle = rgba(point.color, alpha);
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (point.visible && point.matches) {
      state.globeHits.push({
        id: point.id,
        x: point.x,
        y: point.y,
        radius: Math.max(radius + 6, 10),
      });
    }

    if (point.selected && point.visible) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = Math.max(1.5, radius * 0.7);
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawSelectedGlobeLabel(ctx, volcano, centerX, centerY, radius) {
  if (!volcano) {
    return;
  }
  const projected = projectOrthographic(volcano.latitude, volcano.longitude, centerX, centerY, radius);
  if (!projected.visible) {
    return;
  }

  const boxX = clamp(projected.x + 18, 24, refs.globeCanvas.width - 250);
  const boxY = clamp(projected.y - 52, 24, refs.globeCanvas.height - 74);
  const width = 220;
  const height = 52;

  ctx.save();
  ctx.fillStyle = "rgba(5, 12, 19, 0.86)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  roundRect(ctx, boxX, boxY, width, height, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f4f0e8";
  ctx.font = `${Math.max(15, refs.globeCanvas.width * 0.014)}px "Avenir Next", sans-serif`;
  ctx.fillText(volcano.name, boxX + 14, boxY + 22);
  ctx.fillStyle = "rgba(215, 228, 238, 0.72)";
  ctx.font = `${Math.max(12, refs.globeCanvas.width * 0.011)}px "Avenir Next", sans-serif`;
  ctx.fillText(`${volcano.country || "Unknown"} • ${volcano.status}`, boxX + 14, boxY + 40);
  ctx.restore();
}

function drawFlatMap(view) {
  resizeCanvas(refs.mapCanvas, refs.mapStage);
  const ctx = refs.mapCanvas.getContext("2d");
  const width = refs.mapCanvas.width;
  const height = refs.mapCanvas.height;
  const focusIds = new Set(view.facetFiltered.map((volcano) => volcano.id));

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#07111a";
  ctx.fillRect(0, 0, width, height);

  const ocean = ctx.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, "#10385d");
  ocean.addColorStop(1, "#07111a");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let lon = -150; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(235, 223, 197, 0.12)";
  ctx.strokeStyle = "rgba(235, 223, 197, 0.18)";
  ctx.lineWidth = 1;
  for (const ring of data.land_rings) {
    drawFlatRing(ctx, ring, width, height);
  }

  const points = [];
  for (const volcano of view.all) {
    const point = projectFlat(volcano.latitude, volcano.longitude, width, height);
    points.push({
      id: volcano.id,
      x: point.x,
      y: point.y,
      matches: focusIds.has(volcano.id),
      selected: volcano.id === state.selectedId,
      color: colorForFacet(view.dimension.id, volcano[view.dimension.id]),
      volcano,
    });
  }

  state.mapHits = [];
  for (const point of points) {
    const radius = point.selected ? 4.8 : point.matches ? 2.7 : 1.5;
    const alpha = point.selected ? 1 : point.matches ? 0.9 : 0.16;
    ctx.fillStyle = rgba(point.color, alpha);
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius * (window.devicePixelRatio || 1), 0, Math.PI * 2);
    ctx.fill();

    if (point.matches || point.selected) {
      state.mapHits.push({
        id: point.id,
        x: point.x,
        y: point.y,
        radius: 10,
      });
    }

    if (point.selected) {
      ctx.strokeStyle = "rgba(255,255,255,0.84)";
      ctx.lineWidth = 1.5 * (window.devicePixelRatio || 1);
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius * (window.devicePixelRatio || 1) + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawFlatRing(ctx, ring, width, height) {
  ctx.beginPath();
  let started = false;
  let previousLon = null;
  for (const [longitude, latitude] of ring) {
    const point = projectFlat(latitude, longitude, width, height);
    if (previousLon != null && Math.abs(longitude - previousLon) > 180) {
      started = false;
    }
    if (!started) {
      ctx.moveTo(point.x, point.y);
      started = true;
    } else {
      ctx.lineTo(point.x, point.y);
    }
    previousLon = longitude;
  }
  ctx.fill();
  ctx.stroke();
}

function projectOrthographic(latitude, longitude, centerX, centerY, radius) {
  const phi = toRadians(latitude);
  const lambda = toRadians(longitude);
  const phi0 = toRadians(state.globeLat);
  const lambda0 = toRadians(state.globeLon);
  const cosc =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0);
  const x = Math.cos(phi) * Math.sin(lambda - lambda0);
  const y =
    Math.cos(phi0) * Math.sin(phi) -
    Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda - lambda0);
  return {
    x: centerX + x * radius,
    y: centerY - y * radius,
    visible: cosc >= 0,
    depth: cosc,
  };
}

function projectFlat(latitude, longitude, width, height) {
  return {
    x: ((longitude + 180) / 360) * width,
    y: ((90 - latitude) / 180) * height,
  };
}

function markerRadius(volcano, emphasized) {
  const base = 1.3 + Math.min(4.4, (volcano.max_vei || 0) * 0.38);
  return emphasized ? base + 1.8 : base;
}

function getCanvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width ? canvas.width / rect.width : 1;
  const scaleY = rect.height ? canvas.height / rect.height : 1;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function hitTest(points, x, y, minRadius) {
  for (let index = points.length - 1; index >= 0; index -= 1) {
    const point = points[index];
    const radius = Math.max(point.radius || 0, minRadius);
    const dx = x - point.x;
    const dy = y - point.y;
    if (dx * dx + dy * dy <= radius * radius) {
      return point;
    }
  }
  return null;
}

function generateStars() {
  let seed = 57;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  state.stars = Array.from({ length: 180 }, () => ({
    x: next(),
    y: next(),
    radius: 0.55 + next() * 1.5,
    alpha: 0.18 + next() * 0.52,
    twinkle: 0.7 + next() * 1.5,
    offset: next() * Math.PI * 2,
  }));
}

function colorForFacet(dimensionId, value) {
  return DIMENSIONS[dimensionId].colors[value] || "#8ca1b3";
}

function factLine(label, value) {
  return `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function formatInteger(value) {
  return new Intl.NumberFormat("en-US").format(value || 0);
}

function formatElevation(value) {
  if (value == null) {
    return "Unknown";
  }
  return `${new Intl.NumberFormat("en-US").format(value)} m`;
}

function formatYear(value) {
  if (value == null) {
    return "Unknown";
  }
  return String(value);
}

function formatYearRange(start, end) {
  if (start == null && end == null) {
    return "Unknown date";
  }
  if (start != null && end != null && start !== end) {
    return `${start} to ${end}`;
  }
  return String(start ?? end);
}

function formatVei(value) {
  return value == null ? "Unknown" : `VEI ${value}`;
}

function formatSnapshotDate(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function sortLabel(value) {
  return SORT_OPTIONS.find((option) => option.id === value)?.label.toLowerCase() || value;
}

function sortDirectionLabel(value) {
  return value === "asc" ? "ascending" : "descending";
}

function defaultSortDirection(sortId) {
  return SORT_OPTIONS.find((option) => option.id === sortId)?.defaultDirection || "desc";
}

function compareNumbers(leftValue, rightValue, direction) {
  const left = leftValue ?? (direction === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY);
  const right = rightValue ?? (direction === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY);
  const diff = left - right;
  if (diff !== 0) {
    return diff * direction;
  }
  return 0;
}

function compareText(leftValue, rightValue, direction) {
  const left = leftValue || "";
  const right = rightValue || "";
  const diff = left.localeCompare(right);
  if (diff !== 0) {
    return diff * direction;
  }
  return 0;
}

function compareOrderedValue(leftValue, rightValue, orderedValues, direction) {
  const leftIndex = orderedValues.indexOf(leftValue);
  const rightIndex = orderedValues.indexOf(rightValue);
  const left = leftIndex === -1 ? 999 : leftIndex;
  const right = rightIndex === -1 ? 999 : rightIndex;
  const diff = left - right;
  if (diff !== 0) {
    return diff * direction;
  }
  return compareText(leftValue, rightValue, direction);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

function rgba(hex, alpha) {
  const normalized = hex.replace("#", "");
  const expanded = normalized.length === 3 ? normalized.split("").map((part) => part + part).join("") : normalized;
  const red = Number.parseInt(expanded.slice(0, 2), 16);
  const green = Number.parseInt(expanded.slice(2, 4), 16);
  const blue = Number.parseInt(expanded.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function roundRect(ctx, x, y, width, height, radius) {
  const clamped = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + clamped, y);
  ctx.arcTo(x + width, y, x + width, y + height, clamped);
  ctx.arcTo(x + width, y + height, x, y + height, clamped);
  ctx.arcTo(x, y + height, x, y, clamped);
  ctx.arcTo(x, y, x + width, y, clamped);
  ctx.closePath();
}

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function normalizeLongitude(value) {
  let longitude = value;
  while (longitude > 180) {
    longitude -= 360;
  }
  while (longitude < -180) {
    longitude += 360;
  }
  return longitude;
}

function approach(value, target, easing) {
  return value + (target - value) * easing;
}

function approachAngle(value, target, easing) {
  let delta = target - value;
  while (delta > 180) {
    delta -= 360;
  }
  while (delta < -180) {
    delta += 360;
  }
  return normalizeLongitude(value + delta * easing);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

initialize();
