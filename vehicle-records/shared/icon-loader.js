// ============================================================
// Coolicons loader — loads SVG files from shared/icons/
// Usage in HTML: <span class="ci" data-icon="house" data-size="20"></span>
// Automatically replaces with inline SVG so CSS currentColor works.
// ============================================================

const ICON_BASE = new URL("./icons/", import.meta.url).href;

const cache = new Map();

async function fetchIcon(name) {
  if (cache.has(name)) return cache.get(name);
  try {
    const res = await fetch(`${ICON_BASE}${name}.svg`);
    if (!res.ok) throw new Error(res.statusText);
    let svg = await res.text();
    // Normalize: keep viewBox, allow CSS sizing via width/height attributes overridden
    cache.set(name, svg);
    return svg;
  } catch (e) {
    console.warn(`Icon ${name} not found`, e);
    return "";
  }
}

export async function loadIcons(root = document) {
  const els = root.querySelectorAll(".ci[data-icon]");
  await Promise.all(
    [...els].map(async (el) => {
      const name = el.dataset.icon;
      const size = el.dataset.size || "20";
      let svg = await fetchIcon(name);
      if (!svg) return;
      // Adjust size
      svg = svg.replace(/width="\d+"/, `width="${size}"`).replace(/height="\d+"/, `height="${size}"`);
      // Add class for styling
      svg = svg.replace("<svg", `<svg class="ci-svg"`);
      el.innerHTML = svg;
      el.classList.add("ci-loaded");
    })
  );
}

// Auto-load on import (for ease)
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => loadIcons());
} else {
  loadIcons();
}
