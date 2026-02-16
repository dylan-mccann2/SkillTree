<template>
  <div class="skill-tree-container">
    <canvas
      ref="canvasRef"
      :width="width"
      :height="height"
      style="width: 100%; height: 100%"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseUp"
    />
  </div>
</template>

<script setup lang="ts">
import type { SkillNode, SkillEdge } from '~/types/skillTree';
import { useSkillTreeLayout } from '~/composables/useSkillTreeLayout';

interface Props {
  nodes: SkillNode[];
  edges: SkillEdge[];
}

const props = defineProps<Props>();

const width = ref(0);
const height = ref(0);

const emit = defineEmits<{
  nodeClick: [node: SkillNode];
  nodeUnlock: [node: SkillNode];
  nodeHelp: [node: SkillNode, x: number, y: number];
}>();

const canvasRef = ref<HTMLCanvasElement>();
const hoveredNode = ref<SkillNode | null>(null);

const { ForceDirectedRadialLayout } = useSkillTreeLayout();

// --- Cached state ---
let ctx: CanvasRenderingContext2D | null = null;
let rafId = 0;
let dirty = false;
let cachedRect: DOMRect | null = null;

// --- Pan / drag state ---
let panX = 0;
let panY = 0;
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let didDrag = false;
const DRAG_THRESHOLD = 4;

const darkenCache = new Map<string, string>();

const darkenColor = (color: string): string => {
  let result = darkenCache.get(color);
  if (result) return result;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  result = `rgb(${Math.floor(r * 0.6)},${Math.floor(g * 0.6)},${Math.floor(b * 0.6)})`;
  darkenCache.set(color, result);
  return result;
};

// --- Draw subtle dot grid ---
const drawGrid = () => {
  if (!ctx) return;
  const w = width.value;
  const h = height.value;
  const spacing = 40;
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let x = spacing; x < w; x += spacing) {
    for (let y = spacing; y < h; y += spacing) {
      ctx.fillRect(x - panX % spacing, y - panY % spacing, 1, 1);
    }
  }
};

// --- Draw tier rings directly ---
const drawRings = () => {
  if (!ctx) return;
  const cx = width.value / 2;
  const cy = height.value / 2;

  for (let i = 1; i <= 4; i++) {
    ctx.strokeStyle = `rgba(100,255,218,${0.03 + i * 0.005})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, i * 140, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
};

// --- rAF-batched draw ---
const requestDraw = () => {
  if (!dirty) {
    dirty = true;
    rafId = requestAnimationFrame(draw);
  }
};

const draw = () => {
  dirty = false;
  const canvas = canvasRef.value;
  if (!canvas || !ctx) return;

  const w = width.value;
  const h = height.value;

  ctx.clearRect(0, 0, w, h);

  // Draw grid before panning (screen-space)
  drawGrid();

  ctx.save();
  ctx.translate(panX, panY);

  // Draw tier rings
  drawRings();

  // --- Batch edges by style to minimize state switches ---
  const lockedEdges: SkillEdge[] = [];
  const unlockedEdges: SkillEdge[] = [];
  const edgeArrows = new Map<string, { toX: number; toY: number; angle: number }[]>();
  const edgeLabels: { label: string; mx: number; my: number }[] = [];

  for (let i = 0; i < props.edges.length; i++) {
    const edge = props.edges[i]!;
    if (edge.to.unlocked) {
      unlockedEdges.push(edge);
    } else {
      lockedEdges.push(edge);
    }
  }

  // Unfinished edges — dashed, tinted with the target node's color
  if (lockedEdges.length > 0) {
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1;
    for (let i = 0; i < lockedEdges.length; i++) {
      const e = lockedEdges[i]!;
      const angle = Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x);
      ctx.beginPath();
      ctx.moveTo(
        e.from.x + e.from.radius * Math.cos(angle),
        e.from.y + e.from.radius * Math.sin(angle)
      );
      ctx.lineTo(
        e.to.x - e.to.radius * Math.cos(angle),
        e.to.y - e.to.radius * Math.sin(angle)
      );
      ctx.strokeStyle = e.to.color + '18';
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Unlocked edges — glow layer + crisp line
  if (unlockedEdges.length > 0) {
    // Glow pass
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    for (let i = 0; i < unlockedEdges.length; i++) {
      const e = unlockedEdges[i]!;
      const angle = Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x);
      ctx.beginPath();
      ctx.moveTo(
        e.from.x + e.from.radius * Math.cos(angle),
        e.from.y + e.from.radius * Math.sin(angle)
      );
      ctx.lineTo(
        e.to.x - e.to.radius * Math.cos(angle),
        e.to.y - e.to.radius * Math.sin(angle)
      );
      ctx.strokeStyle = e.to.color;
      ctx.stroke();
    }
    ctx.restore();

    // Crisp edge pass
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < unlockedEdges.length; i++) {
      const e = unlockedEdges[i]!;
      const angle = Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x);
      const toX = e.to.x - e.to.radius * Math.cos(angle);
      const toY = e.to.y - e.to.radius * Math.sin(angle);
      ctx.moveTo(
        e.from.x + e.from.radius * Math.cos(angle),
        e.from.y + e.from.radius * Math.sin(angle)
      );
      ctx.lineTo(toX, toY);

      // Collect arrows grouped by color
      const color = e.to.color;
      let arr = edgeArrows.get(color);
      if (!arr) { arr = []; edgeArrows.set(color, arr); }
      arr.push({ toX, toY, angle });

      // Collect labels
      if (e.label) {
        edgeLabels.push({
          label: e.label,
          mx: (e.from.x + e.to.x) / 2,
          my: (e.from.y + e.to.y) / 2,
        });
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Arrows batched by color
    const headLen = 10;
    const piOver6 = Math.PI / 6;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    edgeArrows.forEach((arrows, color) => {
      ctx!.beginPath();
      for (let i = 0; i < arrows.length; i++) {
        const a = arrows[i]!;
        ctx!.moveTo(
          a.toX - headLen * Math.cos(a.angle - piOver6),
          a.toY - headLen * Math.sin(a.angle - piOver6)
        );
        ctx!.lineTo(a.toX, a.toY);
        ctx!.lineTo(
          a.toX - headLen * Math.cos(a.angle + piOver6),
          a.toY - headLen * Math.sin(a.angle + piOver6)
        );
      }
      ctx!.strokeStyle = color;
      ctx!.stroke();
    });

    // Edge labels
    if (edgeLabels.length > 0) {
      ctx.font = '500 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < edgeLabels.length; i++) {
        const l = edgeLabels[i]!;
        const metrics = ctx.measureText(l.label);
        ctx.fillStyle = 'rgba(10, 10, 26, 0.85)';
        const pad = 6;
        const bw = metrics.width + pad * 2;
        const bh = 18;
        const bx = l.mx - bw / 2;
        const by = l.my - bh / 2;
        // Rounded rect for label bg
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(100,255,218,0.2)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        ctx.fillStyle = '#64ffda';
        ctx.fillText(l.label, l.mx, l.my);
      }
    }
  }

  // --- Draw nodes ---
  const hovered = hoveredNode.value;

  // Pass 1: outer glow for unlocked nodes
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (!node.unlocked) continue;
    const isHov = node === hovered;
    const glowRadius = node.radius * (isHov ? 2.2 : 1.8);
    const gradient = ctx.createRadialGradient(
      node.x, node.y, node.radius * 0.6,
      node.x, node.y, glowRadius
    );
    gradient.addColorStop(0, node.color + (isHov ? '30' : '18'));
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(node.x, node.y, glowRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 2: unfinished node fills — hollow with subtle tinted interior
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (node.unlocked) continue;
    // Subtle tinted fill hinting at the node's eventual color
    ctx.fillStyle = node.color + '08';
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 3: unlocked node fills
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (!node.unlocked) continue;
    const gradient = ctx.createRadialGradient(
      node.x - node.radius * 0.25, node.y - node.radius * 0.25, 0,
      node.x, node.y, node.radius
    );
    gradient.addColorStop(0, node.color + 'cc');
    gradient.addColorStop(0.7, darkenColor(node.color));
    gradient.addColorStop(1, darkenColor(node.color));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fill();

    // Inner highlight arc (shine)
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.beginPath();
    ctx.arc(node.x, node.y - node.radius * 0.15, node.radius * 0.75, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Pass 4: borders
  // Unfinished borders — dashed outline in the node's color (dimmed)
  ctx.setLineDash([5, 5]);
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (node.unlocked) continue;
    const isHov = node === hovered;
    ctx.strokeStyle = node.color + (isHov ? '55' : '28');
    ctx.lineWidth = isHov ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Unlocked borders — colored, per-node
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (!node.unlocked) continue;
    const isHov = node === hovered;
    ctx.strokeStyle = node.color + (isHov ? 'cc' : '55');
    ctx.lineWidth = isHov ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Pass 5: text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Unfinished labels — dimmed text in the node's color
  ctx.font = '600 11px Inter, sans-serif';
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (node.unlocked) continue;
    ctx.fillStyle = node.color + '40';
    ctx.fillText(node.text, node.x, node.y);
  }

  // Unlocked labels — with subtle text shadow
  ctx.font = '600 11px Inter, sans-serif';
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (!node.unlocked) continue;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(node.text, node.x + 0.5, node.y + 0.5);
    // Text
    ctx.fillStyle = '#fff';
    ctx.fillText(node.text, node.x, node.y);
  }

  // Pass 6: tier badges
  const badgeNodes: SkillNode[] = [];
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (node.tier > 0) badgeNodes.push(node);
  }

  if (badgeNodes.length > 0) {
    for (let i = 0; i < badgeNodes.length; i++) {
      const n = badgeNodes[i]!;
      const bx = n.x + n.radius * 0.7;
      const by = n.y - n.radius * 0.7;
      const br = 8;
      // Badge bg
      ctx.fillStyle = 'rgba(10,10,26,0.85)';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      // Badge border
      ctx.strokeStyle = n.color + '44';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
      // Badge text
      ctx.fillStyle = n.unlocked ? n.color : 'rgba(255,255,255,0.25)';
      ctx.font = '600 8px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('T' + n.tier, bx, by);
    }
  }

  // Pass 7: info icons (only for non-root nodes)
  const infoNodes: SkillNode[] = [];
  for (let i = 0; i < props.nodes.length; i++) {
    const node = props.nodes[i]!;
    if (node.tier > 0) infoNodes.push(node);
  }

  if (infoNodes.length > 0) {
    for (let i = 0; i < infoNodes.length; i++) {
      const n = infoNodes[i]!;
      const ix = n.x - n.radius * 0.7;
      const iy = n.y - n.radius * 0.7;
      const ir = 9;
      
      // Store info icon position for hit detection
      (n as any).infoIconX = ix;
      (n as any).infoIconY = iy;
      (n as any).infoIconRadius = ir;
      
      // Icon bg
      const isHoveringInfo = hovered === n && (n as any).hoveringInfo;
      ctx.fillStyle = isHoveringInfo ? 'rgba(100,255,218,0.25)' : 'rgba(10,10,26,0.85)';
      ctx.beginPath();
      ctx.arc(ix, iy, ir, 0, Math.PI * 2);
      ctx.fill();
      
      // Icon border
      ctx.strokeStyle = isHoveringInfo ? '#64ffda' : 'rgba(100,255,218,0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ix, iy, ir, 0, Math.PI * 2);
      ctx.stroke();
      
      // Draw "i" icon
      ctx.fillStyle = isHoveringInfo ? '#64ffda' : 'rgba(100,255,218,0.7)';
      ctx.font = '700 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('i', ix, iy);
    }
  }

  ctx.restore();
};

// --- Hit testing (squared distance, no sqrt) ---
const getNodeAt = (x: number, y: number): SkillNode | null => {
  for (let i = props.nodes.length - 1; i >= 0; i--) {
    const node = props.nodes[i];
    if (!node) continue;
    const dx = x - node.x;
    const dy = y - node.y;
    if (dx * dx + dy * dy <= node.radius * node.radius) {
      return node;
    }
  }
  return null;
};

// --- Coordinate helpers (cached rect) ---
const updateCachedRect = () => {
  const canvas = canvasRef.value;
  if (canvas) cachedRect = canvas.getBoundingClientRect();
};

/** Convert a mouse event to world coordinates (accounting for pan). */
const canvasCoords = (e: MouseEvent): [number, number] | null => {
  if (!cachedRect || !canvasRef.value) return null;
  const scaleX = canvasRef.value.width / cachedRect.width;
  const scaleY = canvasRef.value.height / cachedRect.height;
  return [
    (e.clientX - cachedRect.left) * scaleX - panX,
    (e.clientY - cachedRect.top) * scaleY - panY,
  ];
};

/** Convert a mouse event to raw canvas pixels (ignoring pan). */
const rawCanvasCoords = (e: MouseEvent): [number, number] | null => {
  if (!cachedRect || !canvasRef.value) return null;
  const scaleX = canvasRef.value.width / cachedRect.width;
  const scaleY = canvasRef.value.height / cachedRect.height;
  return [
    (e.clientX - cachedRect.left) * scaleX,
    (e.clientY - cachedRect.top) * scaleY,
  ];
};

const lockDescendants = (node: SkillNode) => {
  for (const child of node.children) {
    child.unlocked = false;
    lockDescendants(child);
  }
};

const handleMouseDown = (e: MouseEvent) => {
  const coords = rawCanvasCoords(e);
  if (!coords) return;
  isDragging = true;
  didDrag = false;
  dragStartX = coords[0];
  dragStartY = coords[1];
};

const handleMouseUp = (e: MouseEvent) => {
  if (!isDragging) return;
  isDragging = false;

  // If we didn't drag past the threshold, treat as a click
  if (!didDrag) {
    const coords = canvasCoords(e);
    if (!coords) return;
    const node = getNodeAt(coords[0], coords[1]);
    if (node) {
      // Check if clicking on info icon
      const infoIconX = (node as any).infoIconX;
      const infoIconY = (node as any).infoIconY;
      const infoIconRadius = (node as any).infoIconRadius;
      
      if (infoIconX !== undefined && infoIconY !== undefined && infoIconRadius !== undefined) {
        const dx = coords[0] - infoIconX;
        const dy = coords[1] - infoIconY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance <= infoIconRadius) {
          // Clicked on info icon - emit help event
          const rawCoords = rawCanvasCoords(e);
          if (rawCoords) {
            emit('nodeHelp', node, rawCoords[0], rawCoords[1]);
          }
          return;
        }
      }
      
      // Regular node click
      emit('nodeClick', node);
      if (node.tier === 0 || (node.parent && node.parent.unlocked)) {
        node.unlocked = !node.unlocked;
        if (!node.unlocked) {
          lockDescendants(node);
        }
        emit('nodeUnlock', node);
        requestDraw();
      }
    }
  }
};

const handleMouseMove = (e: MouseEvent) => {
  if (isDragging) {
    const coords = rawCanvasCoords(e);
    if (!coords) return;
    const dx = coords[0] - dragStartX;
    const dy = coords[1] - dragStartY;

    if (!didDrag && dx * dx + dy * dy > DRAG_THRESHOLD * DRAG_THRESHOLD) {
      didDrag = true;
    }

    if (didDrag) {
      panX += dx;
      panY += dy;
      dragStartX = coords[0];
      dragStartY = coords[1];
      canvasRef.value!.style.cursor = 'grabbing';
      requestDraw();
    }
    return;
  }

  // Hover detection
  const coords = canvasCoords(e);
  if (!coords) return;
  const node = getNodeAt(coords[0], coords[1]);
  
  // Check if hovering over info icon
  if (node) {
    const infoIconX = (node as any).infoIconX;
    const infoIconY = (node as any).infoIconY;
    const infoIconRadius = (node as any).infoIconRadius;
    
    if (infoIconX !== undefined && infoIconY !== undefined && infoIconRadius !== undefined) {
      const dx = coords[0] - infoIconX;
      const dy = coords[1] - infoIconY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      (node as any).hoveringInfo = distance <= infoIconRadius;
    }
  }
  
  if (node !== hoveredNode.value) {
    hoveredNode.value = node;
    canvasRef.value!.style.cursor = node ? 'pointer' : 'grab';
    requestDraw();
  }
};

// Re-layout when nodes or canvas size changes
watch([() => props.nodes, width, height], () => {
  if (props.nodes.length > 0 && width.value > 0 && height.value > 0) {
    const layout = new ForceDirectedRadialLayout(
      width.value / 2,
      height.value / 2
    );
    layout.simulate(props.nodes, props.edges);
    updateCachedRect();
    requestDraw();
  }
}, { immediate: true });

// Observe parent size and sync canvas dimensions
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  ctx = canvasRef.value?.getContext('2d') ?? null;
  const container = canvasRef.value?.parentElement;
  if (container) {
    resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const rect = entry.contentRect;
      width.value = rect.width;
      height.value = rect.height;
    });
    resizeObserver.observe(container);
  }
});

onUnmounted(() => {
  resizeObserver?.disconnect();
  if (rafId) cancelAnimationFrame(rafId);
});
</script>

<style scoped>
.skill-tree-container {
  width: 100%;
  height: 100%;
  background: radial-gradient(ellipse at 50% 50%, #0e0e24 0%, #080816 100%);
  overflow: hidden;
}

canvas {
  display: block;
  cursor: grab;
}
</style>