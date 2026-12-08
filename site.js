const graph = document.querySelector("#binding-graph");
const canvas = document.querySelector("#binding-edges");
const context = canvas.getContext("2d");
const controls = document.querySelector(".binding-actions");
const layoutButton = document.querySelector("#binding-layout");
const swapButton = document.querySelector("#binding-swap");
const graphNote = document.querySelector("#binding-note");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const people = ["person-deniz", "person-selin", "person-arda"].map(id => document.getElementById(id));
const titles = ["role-chair", "role-member", "role-director"].map(id => document.getElementById(id));
const lineColors = ["#d9ee9d", "#9cd6ae", "#f4c58e"];
let alternateLayout = false;
let titlesSwapped = false;
let frame = 0;

function drawGraph(progress = 1) {
  if (!context) return;
  const bounds = graph.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(bounds.width * scale);
  const height = Math.round(bounds.height * scale);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, bounds.width, bounds.height);

  const linkedTitles = titlesSwapped ? [titles[1], titles[0], titles[2]] : titles;
  people.forEach((person, index) => {
    const from = person.getBoundingClientRect();
    const to = linkedTitles[index].getBoundingClientRect();
    const x1 = from.right - bounds.left;
    const x2 = to.left - bounds.left;
    const y1 = from.top + from.height / 2 - bounds.top;
    const y2 = to.top + to.height / 2 - bounds.top;
    const midpoint = (x1 + x2) / 2;
    context.save();
    context.beginPath();
    context.rect(x1, 0, (x2 - x1 + 2) * progress, bounds.height);
    context.clip();
    context.beginPath();
    context.moveTo(x1, y1);
    context.bezierCurveTo(midpoint, y1, midpoint, y2, x2 + 1, y2);
    context.lineWidth = 1.55;
    context.strokeStyle = lineColors[index];
    context.stroke();
    context.restore();
  });
}

function animateGraph() {
  cancelAnimationFrame(frame);
  if (reducedMotion.matches) {
    drawGraph();
    return;
  }
  const start = performance.now();
  function animate(now) {
    const time = Math.min((now - start) / 310, 1);
    drawGraph(1 - (1 - time) ** 2);
    if (time < 1) frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
}

layoutButton.addEventListener("click", () => {
  alternateLayout = !alternateLayout;
  graph.dataset.layout = alternateLayout ? "columns" : "rows";
  layoutButton.setAttribute("aria-pressed", String(alternateLayout));
  graphNote.textContent =
    "Layout changed. " +
    (titlesSwapped ? "Deniz remains a Board Member. Selin remains Vice Chair." : "Deniz remains Vice Chair. Selin remains a Board Member.");
  animateGraph();
});

swapButton.addEventListener("click", () => {
  titlesSwapped = !titlesSwapped;
  swapButton.setAttribute("aria-pressed", String(titlesSwapped));
  graphNote.textContent = titlesSwapped
    ? "Titles swapped. Deniz is now a Board Member, and Selin is Vice Chair. Arda is still Director."
    : "Original assignments restored. Deniz is Vice Chair, Selin is a Board Member, and Arda is Director.";
  animateGraph();
});

if (context) {
  controls.hidden = false;
  window.addEventListener("resize", () => drawGraph(), { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(() => drawGraph()).observe(graph);
  drawGraph();
}

const navLinks = [...document.querySelectorAll(".nav a")];
if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver(entries => {
    const current = entries.find(entry => entry.isIntersecting);
    if (!current) return;
    navLinks.forEach(link => {
      if (link.hash === "#" + current.target.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-14% 0px -64% 0px" });
  navLinks.forEach(link => sectionObserver.observe(document.querySelector(link.hash)));
}

document.querySelectorAll(".map-pin").forEach(pin => {
  pin.addEventListener("click", () => {
    document.querySelector(pin.hash).open = true;
  });
});
