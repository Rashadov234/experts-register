import { GOVERNORATE_ORDER } from '../../constants/labels.js';
import { formatNumber, prefersReducedMotion } from '../../utils/format.js';

/**
 * Canvas engine for the "Every dot is a name" field.
 *
 * Draws one small square per person, coloured by governorate, and animates the dots
 * between groupings. Each group is packed as a sunflower (phyllotaxis) disc whose
 * area is proportional to its count.
 *
 * Usage:
 *   const field = createCrowdCanvas(canvas, people);
 *   const counts = field.setGrouping(grouping);  // animates; returns the count per group
 *   field.clusterAt(x, y);                       // -> cluster under the pointer, or undefined
 *   field.destroy();
 */

const ANIMATION_MS = 1400;
const MAX_START_DELAY = 0.35; // each dot starts up to 35% of the animation late, for a "swarm" feel
const GOLDEN_ANGLE = 2.39996;
const GOVERNORATE_COUNT = GOVERNORATE_ORDER.length;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createCrowdCanvas(canvas, people) {
  const context = canvas.getContext('2d');
  const count = people.length;

  // Current, target and start positions of every dot.
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const targetX = new Float32Array(count);
  const targetY = new Float32Array(count);
  const startX = new Float32Array(count);
  const startY = new Float32Array(count);
  const startDelay = new Float32Array(count).map(() => Math.random() * MAX_START_DELAY);
  const colorSlot = people.map((p) => p.governorateSlot);

  // Dots of the same governorate are placed next to each other, so each disc shows rings of colour.
  const drawOrder = [...people.keys()].sort((a, b) => colorSlot[a] - colorSlot[b]);

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let clusters = [];
  let grouping = null;
  let animationStart = 0;
  let animating = false;
  let colors = readColors();

  /* ---------- colours (resolved through the DOM so light-dark() theme values work) ---------- */
  function resolveColor(cssVariable) {
    const probe = document.createElement('i');
    probe.style.display = 'none';
    probe.style.color = `var(${cssVariable})`;
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }

  function readColors() {
    return {
      governorates: GOVERNORATE_ORDER.map((_, i) => resolveColor(`--g${i}`)),
      ink: resolveColor('--ink'),
      muted: resolveColor('--muted'),
    };
  }

  /* ---------- layout ---------- */
  function measure() {
    pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
  }

  /** Computes the cluster discs and every dot's target position. Returns the count per group. */
  function layout() {
    const groupCount = grouping.groups.length;
    const groupOfPerson = people.map(grouping.groupOf);
    const counts = new Array(groupCount).fill(0);
    groupOfPerson.forEach((g) => counts[g]++);

    const columns = width < 560 ? 2 : groupCount <= 4 ? groupCount : groupCount <= 6 ? 3 : 4;
    const rows = Math.ceil(groupCount / columns);
    const cellWidth = width / columns;
    const cellHeight = (height - 10) / rows;
    const maxRadius = (Math.min(cellWidth, cellHeight - 34) / 2) * 0.92;
    const spacing = maxRadius / Math.sqrt(Math.max(...counts));

    clusters = grouping.groups.map((group, i) => ({
      ...group,
      index: i,
      centerX: cellWidth * (i % columns) + cellWidth / 2,
      centerY: cellHeight * Math.floor(i / columns) + cellHeight / 2 + 12,
      radius: Math.max(14, spacing * Math.sqrt(counts[i])),
      count: counts[i],
    }));

    const placedInGroup = new Array(groupCount).fill(0);
    for (const i of drawOrder) {
      const cluster = clusters[groupOfPerson[i]];
      const n = placedInGroup[cluster.index]++;
      const angle = n * GOLDEN_ANGLE;
      const distance = spacing * Math.sqrt(n + 0.5);
      targetX[i] = cluster.centerX + distance * Math.cos(angle);
      targetY[i] = cluster.centerY + distance * Math.sin(angle);
    }
    return counts;
  }

  /* ---------- drawing ---------- */
  function drawFrame(now) {
    const progress = Math.min(1, (now - animationStart) / ANIMATION_MS);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);

    const dotSize = Math.max(1.1, Math.min(2, (width / 700) * 1.5));

    // One path per colour keeps this fast with ~16,000 dots.
    for (let slot = 0; slot < GOVERNORATE_COUNT; slot++) {
      context.fillStyle = colors.governorates[slot];
      context.beginPath();
      for (let i = 0; i < count; i++) {
        if (colorSlot[i] !== slot) continue;
        const local = Math.min(1, Math.max(0, (progress - startDelay[i]) / (1 - MAX_START_DELAY)));
        const eased = easeInOutCubic(local);
        x[i] = startX[i] + (targetX[i] - startX[i]) * eased;
        y[i] = startY[i] + (targetY[i] - startY[i]) * eased;
        context.rect(x[i] - dotSize / 2, y[i] - dotSize / 2, dotSize, dotSize);
      }
      context.fill();
    }

    // Cluster labels fade in with the movement.
    context.textAlign = 'center';
    context.globalAlpha = Math.min(1, progress * 1.6);
    clusters.forEach((cluster) => {
      context.fillStyle = colors.ink;
      context.font = '700 13.5px Cairo, sans-serif';
      context.fillText(cluster.label, cluster.centerX, cluster.centerY - cluster.radius - 16);
      context.fillStyle = colors.muted;
      context.font = '600 12.5px Cairo, sans-serif';
      context.fillText(formatNumber(cluster.count), cluster.centerX, cluster.centerY - cluster.radius - 2);
    });
    context.globalAlpha = 1;

    if (progress < 1) requestAnimationFrame(drawFrame);
    else animating = false;
  }

  function startAnimation({ instant = false } = {}) {
    animationStart = performance.now() - (instant || prefersReducedMotion() ? ANIMATION_MS * 4 : 0);
    if (!animating) {
      animating = true;
      requestAnimationFrame(drawFrame);
    }
  }

  /** Redraws the current layout without animating (after a resize or theme change). */
  function redrawInPlace() {
    startX.set(targetX);
    startY.set(targetY);
    startAnimation({ instant: true });
  }

  /* ---------- public API ---------- */
  let isFirstGrouping = true;

  function setGrouping(nextGrouping) {
    grouping = nextGrouping;
    if (isFirstGrouping) {
      // The very first time, dots fly in from random positions.
      for (let i = 0; i < count; i++) {
        startX[i] = Math.random() * width;
        startY[i] = Math.random() * height;
      }
      isFirstGrouping = false;
    } else {
      startX.set(x);
      startY.set(y);
    }
    const counts = layout();
    startAnimation();
    return counts;
  }

  function clusterAt(pointerX, pointerY) {
    return clusters.find((c) => Math.hypot(pointerX - c.centerX, pointerY - c.centerY) < c.radius + 12);
  }

  // Keep the drawing sharp and correctly laid out when the canvas is resized.
  const resizeObserver = new ResizeObserver(() => {
    if (Math.abs(canvas.clientWidth - width) < 2 && canvas.clientHeight === height) return;
    measure();
    if (grouping) {
      layout();
      redrawInPlace();
    }
  });
  resizeObserver.observe(canvas);

  // Re-read the colours when the system or the viewer switches light/dark.
  const colorSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const onThemeChange = () => {
    colors = readColors();
    if (grouping) redrawInPlace();
  };
  colorSchemeQuery.addEventListener('change', onThemeChange);
  const themeObserver = new MutationObserver(onThemeChange);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  measure();

  return {
    setGrouping,
    clusterAt,
    destroy() {
      resizeObserver.disconnect();
      themeObserver.disconnect();
      colorSchemeQuery.removeEventListener('change', onThemeChange);
    },
  };
}
