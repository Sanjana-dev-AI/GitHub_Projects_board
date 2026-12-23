const starterProjects = [
  {
    id: "dsa-java",
    name: "DSA with Java",
    type: "DSA",
    category: "Programming",
    description: "A learning and practice tracker for building strong data structures and algorithms fundamentals.",
    repo_url: null,
    board_url: "https://github.com/users/Sanjana-dev-AI/projects/8",
  },
];

const projectGrid = document.querySelector("#project-grid");
const carouselControls = document.querySelector("#carousel-controls");
const previousProjectsButton = document.querySelector("#previous-projects-button");
const nextProjectsButton = document.querySelector("#next-projects-button");
const projectSlideStatus = document.querySelector("#project-slide-status");
const filterList = document.querySelector("#filter-list");
const searchInput = document.querySelector("#project-search");
const projectCount = document.querySelector("#project-count");
const emptyState = document.querySelector("#empty-state");
const appNotice = document.querySelector("#app-notice");
const appNoticeMessage = document.querySelector("#app-notice-message");
const addProjectButton = document.querySelector("#add-project-button");
const downloadProjectsButton = document.querySelector("#download-projects-button");
const dialog = document.querySelector("#project-dialog");
const form = document.querySelector("#project-form");

const storageKey = "sanjana-portfolio-projects-v1";
const sharedProjectsUrl = "projects.json";
const hasConfiguredPassphrase = typeof window.PORTFOLIO_OWNER_PASSPHRASE === "string" &&
  window.PORTFOLIO_OWNER_PASSPHRASE.length > 0;
const ownerPassphrase = hasConfiguredPassphrase ? window.PORTFOLIO_OWNER_PASSPHRASE : "X";
let projects = starterProjects;
let activeCategory = "All";
let ownerToolsUnlocked = false;
let editingProjectId = null;

function showNotice(message, kind = "info") {
  appNoticeMessage.textContent = message;
  appNotice.dataset.kind = kind;
  appNotice.hidden = false;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function isValidProjectList(value) {
  return Array.isArray(value) && value.every((project) =>
    project &&
    typeof project.id === "string" &&
    typeof project.name === "string" &&
    typeof project.type === "string" &&
    typeof project.category === "string"
  );
}

function persistProjects(nextProjects) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(nextProjects));
    return true;
  } catch (error) {
    console.error("Could not save portfolio projects in this browser.", error);
    showNotice("Changes could not be saved in this browser. Check available storage and try again.", "error");
    return false;
  }
}

function exportSharedProjects(nextProjects) {
  const blob = new Blob(
    [`${JSON.stringify(nextProjects, null, 2)}\n`],
    { type: "application/json" }
  );
  const downloadUrl = URL.createObjectURL(blob);
  const downloadLink = document.createElement("a");
  downloadLink.href = downloadUrl;
  downloadLink.download = "projects.json";
  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  URL.revokeObjectURL(downloadUrl);
}

async function loadProjects() {
  try {
    const response = await fetch(`${sharedProjectsUrl}?v=${Date.now()}`, {
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Could not load shared projects (${response.status}).`);

    const sharedProjects = await response.json();
    if (!isValidProjectList(sharedProjects)) {
      throw new TypeError("Shared project data has an invalid format.");
    }

    let combinedProjects = sharedProjects;
    try {
      const cachedValue = window.localStorage.getItem(storageKey);
      if (cachedValue !== null) {
        const cachedProjects = JSON.parse(cachedValue);
        if (isValidProjectList(cachedProjects)) {
          const sharedIds = new Set(sharedProjects.map((project) => project.id));
          const locallyAddedProjects = cachedProjects.filter((project) => !sharedIds.has(project.id));
          combinedProjects = [...sharedProjects, ...locallyAddedProjects];
        }
      }
    } catch (cacheError) {
      console.warn("Could not merge cached projects with the shared project list.", cacheError);
    }

    projects = combinedProjects;
    persistProjects(projects);
    return;
  } catch (error) {
    console.warn("Could not load shared projects. Falling back to browser storage.", error);
  }

  try {
    const storedProjects = window.localStorage.getItem(storageKey);
    if (storedProjects === null) {
      projects = starterProjects;
      persistProjects(projects);
      return;
    }

    const parsedProjects = JSON.parse(storedProjects);
    if (!isValidProjectList(parsedProjects)) {
      throw new TypeError("Saved project data has an invalid format.");
    }
    projects = parsedProjects;
  } catch (error) {
    console.error("Could not load portfolio projects from this browser.", error);
    projects = starterProjects;
    showNotice("Saved projects could not be read. The starter project list is shown instead.", "error");
  }
}

function safeExternalUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function renderFilters() {
  const categories = [...new Set(projects.map((project) => project.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  const options = ["All", ...categories];
  if (!options.includes(activeCategory)) activeCategory = "All";
  filterList.innerHTML = options.map((category) => `
    <button class="filter-chip${category === activeCategory ? " selected" : ""}" type="button"
      data-category="${escapeHtml(category)}" aria-pressed="${category === activeCategory}">
      ${escapeHtml(category)}
    </button>
  `).join("");
}

function updateCarouselControls() {
  const cards = [...projectGrid.children];
  const maxScroll = projectGrid.scrollWidth - projectGrid.clientWidth;
  carouselControls.hidden = cards.length < 2 || maxScroll <= 1;
  if (!cards.length) return;

  const styles = window.getComputedStyle(projectGrid);
  const gap = Number.parseFloat(styles.columnGap) || 0;
  const cardStep = cards[0].getBoundingClientRect().width + gap;
  const firstVisibleIndex = Math.min(
    cards.length - 1,
    Math.round(projectGrid.scrollLeft / cardStep)
  );
  projectSlideStatus.textContent =
    `${String(Math.max(0, firstVisibleIndex) + 1).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}`;
  previousProjectsButton.disabled = projectGrid.scrollLeft <= 1;
  nextProjectsButton.disabled = projectGrid.scrollLeft >= maxScroll - 1;
}

function moveProjectSlider(direction) {
  const firstCard = projectGrid.querySelector(".project-card");
  if (!firstCard) return;
  const styles = window.getComputedStyle(projectGrid);
  const gap = Number.parseFloat(styles.columnGap) || 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  projectGrid.scrollBy({
    left: direction * (firstCard.getBoundingClientRect().width + gap),
    behavior: reduceMotion ? "auto" : "smooth",
  });
}

function projectCard(project, index) {
  const accent = ["", " icon-purple", " icon-peach"][index % 3];
  const initial = escapeHtml(project.type.slice(0, 2).toUpperCase());
  const boardUrl = safeExternalUrl(project.board_url);
  const insightUrl = safeExternalUrl(project.insight_url);
  const actionUrl = safeExternalUrl(project.action_url);
  const projectActions = ownerToolsUnlocked ? `
    <details class="card-menu">
      <summary aria-label="Project actions">···</summary>
      <div class="card-menu-content">
        <button type="button" data-edit="${escapeHtml(project.id)}">Edit</button>
        <button class="delete-project" type="button" data-delete="${escapeHtml(project.id)}">Delete</button>
      </div>
    </details>
  ` : '<span class="card-code-mark" aria-hidden="true">&lt;/&gt;</span>';
  const links = [
    boardUrl ? `<a class="card-link card-link-board" href="${escapeHtml(boardUrl)}" target="_blank" rel="noopener noreferrer">Project board <span aria-hidden="true">↗</span></a>` : "",
    insightUrl ? `<a class="card-link card-link-insight" href="${escapeHtml(insightUrl)}" target="_blank" rel="noopener noreferrer">Insight <span aria-hidden="true">↗</span></a>` : "",
    actionUrl ? `<a class="card-link card-link-action" href="${escapeHtml(actionUrl)}" target="_blank" rel="noopener noreferrer">Action <span aria-hidden="true">↗</span></a>` : "",
  ].filter(Boolean).join("");
  return `
    <article class="project-card">
      <div class="card-top">
        <span class="card-number">${String(index + 1).padStart(2, "0")} / PROJECT</span>
        ${projectActions}
      </div>
      <div class="card-icon${accent}" aria-hidden="true">${initial}</div>
      <h3 class="card-title">${escapeHtml(project.name)}</h3>
      <p class="card-description">${escapeHtml(project.description || "A project in progress. More details coming soon.")}</p>
      <div class="card-meta">
        <span class="meta-tag">${escapeHtml(project.category)}</span>
        <span class="meta-tag type-tag">${escapeHtml(project.type)}</span>
      </div>
      <div class="card-links">${links || '<span class="card-number">LINKS COMING SOON</span>'}</div>
    </article>
  `;
}

function renderProjects() {
  renderFilters();
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visibleProjects = projects.filter((project) => {
    const matchesCategory = activeCategory === "All" || project.category === activeCategory;
    const searchable = [project.name, project.type, project.category, project.description]
      .join(" ").toLocaleLowerCase();
    return matchesCategory && searchable.includes(query);
  });
  projectGrid.innerHTML = visibleProjects.map(projectCard).join("");
  projectGrid.scrollLeft = 0;
  projectGrid.hidden = visibleProjects.length === 0;
  emptyState.hidden = visibleProjects.length !== 0;
  projectCount.textContent = `${String(projects.length).padStart(2, "0")} ${projects.length === 1 ? "PROJECT" : "PROJECTS"}`;
  addProjectButton.hidden = !ownerToolsUnlocked;
  downloadProjectsButton.hidden = !ownerToolsUnlocked;
  updateCarouselControls();
}

function openProjectDialog(project = null) {
  form.reset();
  editingProjectId = project?.id || null;
  document.querySelector("#project-name").value = project?.name || "";
  document.querySelector("#project-type").value = project?.type || "";
  document.querySelector("#project-category").value = project?.category || "";
  document.querySelector("#project-description").value = project?.description || "";
  document.querySelector("#project-board").value = project?.board_url || "";
  document.querySelector("#project-insight").value = project?.insight_url || "";
  document.querySelector("#project-action").value = project?.action_url || "";
  document.querySelector("#dialog-title").innerHTML = project
    ? 'Edit a project<span class="heading-period">.</span>'
    : 'Add a project<span class="heading-period">.</span>';
  document.querySelector("#save-project-button").innerHTML = project
    ? 'Save changes <span aria-hidden="true">↗</span>'
    : 'Save project <span aria-hidden="true">↗</span>';
  dialog.showModal();
  document.querySelector("#project-name").focus();
}

function saveProject(event) {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const project = {
    id: editingProjectId || (
      crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    ),
    name: document.querySelector("#project-name").value.trim(),
    type: document.querySelector("#project-type").value.trim(),
    category: document.querySelector("#project-category").value.trim(),
    description: document.querySelector("#project-description").value.trim(),
    board_url: document.querySelector("#project-board").value.trim() || null,
    insight_url: document.querySelector("#project-insight").value.trim() || null,
    action_url: document.querySelector("#project-action").value.trim() || null,
  };
  const nextProjects = editingProjectId
    ? projects.map((item) => item.id === editingProjectId ? project : item)
    : [...projects, project];
  if (!persistProjects(nextProjects)) return;

  projects = nextProjects;
  activeCategory = "All";
  searchInput.value = "";
  dialog.close();
  exportSharedProjects(nextProjects);
  showNotice(
    `${editingProjectId ? "Project updated." : "Project added."} Downloaded projects.json: replace the repository's projects.json with this file and redeploy.`,
    "success"
  );
  editingProjectId = null;
  renderProjects();
}

function deleteProject(projectId) {
  const project = projects.find((item) => item.id === projectId);
  if (!project || !window.confirm(`Delete "${project.name}" from your portfolio?`)) return;

  const nextProjects = projects.filter((item) => item.id !== projectId);
  if (!persistProjects(nextProjects)) return;
  projects = nextProjects;
  exportSharedProjects(nextProjects);
  showNotice("Project deleted. Downloaded projects.json: replace the repository file and redeploy.", "success");
  renderProjects();
}

searchInput.addEventListener("input", () => {
  if (hasConfiguredPassphrase && searchInput.value === ownerPassphrase) {
    ownerToolsUnlocked = true;
    searchInput.value = "";
    showNotice("Project controls are unlocked for this browser session.", "success");
    renderProjects();
    addProjectButton.focus();
    return;
  }
  renderProjects();
});

projectGrid.addEventListener("scroll", updateCarouselControls, { passive: true });
previousProjectsButton.addEventListener("click", () => moveProjectSlider(-1));
nextProjectsButton.addEventListener("click", () => moveProjectSlider(1));
window.addEventListener("resize", updateCarouselControls);

filterList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderProjects();
});

document.querySelector("#clear-filters-button").addEventListener("click", () => {
  activeCategory = "All";
  searchInput.value = "";
  renderProjects();
});

projectGrid.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit]");
  if (editButton && ownerToolsUnlocked) {
    const project = projects.find((item) => item.id === editButton.dataset.edit);
    if (project) openProjectDialog(project);
    return;
  }
  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton && ownerToolsUnlocked) deleteProject(deleteButton.dataset.delete);
});

addProjectButton.addEventListener("click", () => {
  if (ownerToolsUnlocked) openProjectDialog();
});
downloadProjectsButton.addEventListener("click", () => {
  if (!ownerToolsUnlocked) return;
  exportSharedProjects(projects);
  showNotice("Downloaded projects.json. Replace the repository file, commit, and redeploy.", "success");
});
document.querySelector("#close-dialog-button").addEventListener("click", () => dialog.close());
document.querySelector("#cancel-dialog-button").addEventListener("click", () => dialog.close());
form.addEventListener("submit", (event) => void saveProject(event));

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

async function initializePortfolio() {
  await loadProjects();
  renderProjects();
  if (!hasConfiguredPassphrase) {
    showNotice("Passphrase config is missing. Run node .\\build-config.js before serving the site.", "error");
  }
}

initializePortfolio();

window.addEventListener("storage", (event) => {
  if (event.key !== storageKey || event.newValue === null) return;
  try {
    const updatedProjects = JSON.parse(event.newValue);
    if (!isValidProjectList(updatedProjects)) {
      throw new TypeError("Saved project data has an invalid format.");
    }
    projects = updatedProjects;
    renderProjects();
  } catch (error) {
    console.error("Could not sync portfolio projects from another tab.", error);
    showNotice("Project changes from another tab could not be loaded.", "error");
  }
});
