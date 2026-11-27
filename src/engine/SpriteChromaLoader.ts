import { useEffect, useState } from 'react';

/**
 * Generated Realistic Egyptian Caricature Fighter Sprites (1:1 on #00FF00 green screen)
 * and Hand-Painted 2D Cartoon Cairo Stage Backgrounds (16:9).
 */
export const CHARACTER_SPRITE_URLS: Record<string, string> = {
  al_mowaten: '/src/assets/images/char_citizen_1795789246360.jpg',
  angry_neighbor: '/src/assets/images/char_angry_neighbor_1795789249035.jpg',
  street_sayes: '/src/assets/images/char_street_sayes_1795789249610.jpg',
  work_sayes: '/src/assets/images/char_work_sayes_1795789252176.jpg',
  shouting_grocer: '/src/assets/images/char_shouting_grocer_1795789255850.jpg',
  bawab: '/src/assets/images/char_bawab_1795789255513.jpg',
  bawab_wife: '/src/assets/images/char_bawab_wife_1795789258486.jpg',
  bawab_kids: '/src/assets/images/char_bawab_kids_1795789355170.jpg',
  madame_afaf: '/src/assets/images/char_madam_afaf_1795789260511.jpg',
  fodafone_agent: '/src/assets/images/char_telecom_agent_1795789354508.jpg',
  mid_street_car: '/src/assets/images/char_car_abandoner_1795789326826.jpg',
  double_parking: '/src/assets/images/char_double_parking_1795789328400.jpg',
  wrong_way_truck: '/src/assets/images/char_wrong_driver_1795789325734.jpg',
  learner_driver: '/src/assets/images/char_learner_driver_1795789327443.jpg',
  roba_bekya: '/src/assets/images/char_roba_bekya_1795789327871.jpg',
  freska_seller: '/src/assets/images/char_freska_man_1795789327592.jpg',
  veg_seller: '/src/assets/images/char_veg_seller_1795789326437.jpg',
  amin_el_shorta: '/src/assets/images/char_amin_shorta_1795789328184.jpg',
};

export const STAGE_BG_URLS: Record<string, string> = {
  // Rooftop & Training
  rooftop: '/src/assets/images/bg_cairo_rooftop_1795789235871.jpg',
  training_yard: '/src/assets/images/bg_cairo_rooftop_1795789235871.jpg',
  // Neighborhood Streets & Alleys
  stairwell: '/src/assets/images/bg_street_dawn_1795789234722.jpg',
  building_entrance: '/src/assets/images/bg_street_dawn_1795789234722.jpg',
  neighborhood_street: '/src/assets/images/bg_street_dawn_1795789234722.jpg',
  narrow_alley: '/src/assets/images/bg_street_dawn_1795789234722.jpg',
  bulaq_alley: '/src/assets/images/bg_street_dawn_1795789234722.jpg',
  // Government Bureaucracy Floor 3
  gov_floor3: '/src/assets/images/bg_gov_office_1795789245335.jpg',
  // Modern Red-and-White Telecom / Indoor Store
  telecom_branch: '/src/assets/images/bg_telecom_branch_1795789238764.jpg',
  supermarket: '/src/assets/images/bg_telecom_branch_1795789238764.jpg',
  // Markets
  market_street: '/src/assets/images/bg_ataba_market_1795789243534.jpg',
  // Nile Corniche & Wide Cairo Roads
  corniche: '/src/assets/images/bg_cairo_corniche_1795789239818.jpg',
  main_road: '/src/assets/images/bg_cairo_corniche_1795789239818.jpg',
  office_parking: '/src/assets/images/bg_street_dawn_1795789234722.jpg',
  driving_lot: '/src/assets/images/bg_cairo_corniche_1795789239818.jpg',
  // Midnight Ring Road Checkpoint
  checkpoint: '/src/assets/images/bg_night_bridge_1795789241417.jpg',
};

export const MENU_ROOFTOP_BG_URL = '/src/assets/images/bg_cairo_rooftop_1795789235871.jpg';
export const CAIRO_MAP_BG_URL = '/src/assets/images/bg_cairo_map_1795789245840.jpg';
export const CORNICHE_BG_URL = '/src/assets/images/bg_cairo_corniche_1795789239818.jpg';

export interface ProcessedCharacterSprite {
  charId: string;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  portraitDataUrl: string;
}

const spriteCache = new Map<string, ProcessedCharacterSprite>();
const spritePromises = new Map<string, Promise<ProcessedCharacterSprite | null>>();
const bgImageCache = new Map<string, HTMLImageElement>();
const bgPromises = new Map<string, Promise<HTMLImageElement | null>>();

const portraitListeners = new Set<() => void>();

function notifyPortraitListeners() {
  portraitListeners.forEach((fn) => fn());
}

/**
 * Loads an HTMLImageElement cleanly with zero uncaught errors.
 */
function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Smart Chroma-Key removal for pure #00FF00 green-screen sprites:
 * 1. Flood-fills from outer image borders so realistic olive shirts or dark-green
 *    watermelons inside the character silhouette are NEVER accidentally erased.
 * 2. Also removes interior enclosed pure-neon chroma green gaps (e.g. between legs,
 *    inside a steering wheel, or under a wooden bench).
 * 3. Applies 2-pass edge feathering + green spill suppression so comic ink outlines stay crisp.
 * 4. Auto-crops tightly to the character bounding box (feet touch bottom edge).
 */
function chromaKeyAndCrop(img: HTMLImageElement, charId: string): ProcessedCharacterSprite {
  // Downscale slightly to 512x512 for ultra-fast pixel pass while staying razor sharp at 2D fight scale
  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 512, img.naturalHeight || 512));
  const w = Math.max(1, Math.round((img.naturalWidth || 512) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 512) * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const total = w * h;
  const mask = new Uint8Array(total); // 1 = transparent background

  // Helper: check if pixel is chroma-key green
  const isBorderGreen = (idx: number): boolean => {
    const p = idx * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const maxRB = r > b ? r : b;
    return g > 135 && g - maxRB > 48;
  };

  // Pure neon chroma green for enclosed gaps (never matches dark green watermelon or olive shirt)
  const isPureNeonGreen = (idx: number): boolean => {
    const p = idx * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    return g > 190 && r < 95 && b < 95 && g - Math.max(r, b) > 105;
  };

  // BFS Flood-Fill starting from all 4 outer edges
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (idx: number) => {
    if (mask[idx] === 0 && isBorderGreen(idx)) {
      mask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueue(cur - 1);
    if (cx < w - 1) enqueue(cur + 1);
    if (cy > 0) enqueue(cur - w);
    if (cy < h - 1) enqueue(cur + w);
  }

  // Second pass: catch enclosed neon-green holes (between legs, inside steering wheel, under bench)
  // and flood-fill outward from any interior pure neon pixel
  for (let i = 0; i < total; i++) {
    if (mask[i] === 0 && isPureNeonGreen(i)) {
      mask[i] = 1;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueue(cur - 1);
    if (cx < w - 1) enqueue(cur + 1);
    if (cy > 0) enqueue(cur - w);
    if (cy < h - 1) enqueue(cur + w);
  }

  // Apply transparency to masked background pixels
  for (let i = 0; i < total; i++) {
    if (mask[i] === 1) {
      d[i * 4 + 3] = 0;
    }
  }

  // Edge feathering + green spill suppression on pixels touching transparent background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (mask[idx] === 1) continue;

      const touchesBg =
        mask[idx - 1] === 1 ||
        mask[idx + 1] === 1 ||
        mask[idx - w] === 1 ||
        mask[idx + w] === 1;

      if (touchesBg) {
        const p = idx * 4;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const maxRB = r > b ? r : b;
        if (g > maxRB + 22) {
          // Strong green fringe: soften alpha and clamp green spill
          const excess = g - maxRB;
          d[p + 1] = Math.min(g, maxRB + 6);
          if (excess > 55) {
            d[p + 3] = Math.max(0, Math.round(d[p + 3] * 0.25));
          } else {
            d[p + 3] = Math.max(0, Math.round(d[p + 3] * 0.72));
          }
        }
      }
    }
  }

  // Compute tight bounding box of visible foreground pixels
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = d[(y * w + x) * 4 + 3];
      if (a > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const pad = 4;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = sw;
  cropped.height = sh;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);

  // Create a crisp square Head-and-Shoulders Portrait canvas for HUD / Select / Cut-Ins
  const portSize = 192;
  const port = document.createElement('canvas');
  port.width = portSize;
  port.height = portSize;
  const pctx = port.getContext('2d')!;
  // Focus on upper ~56% of the character centered horizontally
  const cropH = Math.min(sh, Math.round(sh * 0.54));
  const cropW = Math.min(sw, Math.round(cropH * 1.05));
  const cx = Math.max(0, Math.round((sw - cropW) * 0.52));
  pctx.drawImage(cropped, cx, 0, cropW, cropH, 0, 0, portSize, portSize);
  const portraitDataUrl = port.toDataURL('image/png');

  return {
    charId,
    canvas: cropped,
    width: sw,
    height: sh,
    portraitDataUrl,
  };
}

/**
 * Loads & caches a character's chroma-keyed 2D cartoon sprite.
 * Also supports automatic override if custom art is dropped into /public/assets/chars/<id>/idle.png.
 */
export function loadCharacterSprite(charId: string): Promise<ProcessedCharacterSprite | null> {
  if (spriteCache.has(charId)) {
    return Promise.resolve(spriteCache.get(charId)!);
  }
  if (spritePromises.has(charId)) {
    return spritePromises.get(charId)!;
  }

  const promise = (async () => {
    // 1. Try generated Egyptian caricature art first (instant, bundled in src/assets)
    const genUrl = CHARACTER_SPRITE_URLS[charId];
    let img: HTMLImageElement | null = null;
    if (genUrl) {
      img = await loadImage(genUrl);
    }
    // 2. Also check spec §5.5 drop-in path as fallback
    if (!img) {
      img = await loadImage(`/assets/chars/${charId}/idle.png`);
    }
    if (!img) return null;

    const processed = chromaKeyAndCrop(img, charId);
    spriteCache.set(charId, processed);
    notifyPortraitListeners();
    return processed;
  })();

  spritePromises.set(charId, promise);
  return promise;
}

export function getCachedCharacterSprite(charId: string): ProcessedCharacterSprite | null {
  if (!spriteCache.has(charId) && !spritePromises.has(charId)) {
    void loadCharacterSprite(charId);
  }
  return spriteCache.get(charId) ?? null;
}

export function loadStageBackground(url: string): Promise<HTMLImageElement | null> {
  if (bgImageCache.has(url)) {
    return Promise.resolve(bgImageCache.get(url)!);
  }
  if (bgPromises.has(url)) {
    return bgPromises.get(url)!;
  }
  const promise = (async () => {
    const img = await loadImage(url);
    if (img) {
      bgImageCache.set(url, img);
    }
    return img;
  })();
  bgPromises.set(url, promise);
  return promise;
}

export function getCachedBackground(url: string): HTMLImageElement | null {
  if (!bgImageCache.has(url) && !bgPromises.has(url)) {
    void loadStageBackground(url);
  }
  return bgImageCache.get(url) ?? null;
}

export function getStageBgUrl(stageId: string): string {
  return STAGE_BG_URLS[stageId] ?? STAGE_BG_URLS.neighborhood_street;
}

/**
 * Preload core menu/map backgrounds and all 18 character sprites smoothly in the background.
 */
let preloadStarted = false;
export function preloadCoreAssets(): void {
  if (preloadStarted) return;
  preloadStarted = true;

  // Immediate priority: Rooftop, Map, Corniche, Dawn Street + Hero & first opponents
  const priorityBgs = [
    MENU_ROOFTOP_BG_URL,
    CAIRO_MAP_BG_URL,
    CORNICHE_BG_URL,
    ...new Set(Object.values(STAGE_BG_URLS)),
  ];
  priorityBgs.forEach((url) => void loadStageBackground(url));

  const priorityChars = ['al_mowaten', 'angry_neighbor', 'street_sayes', 'bawab', 'madame_afaf'];
  priorityChars.forEach((id) => void loadCharacterSprite(id));

  // Stagger remaining characters gently so UI frame rate stays butter smooth
  const remaining = Object.keys(CHARACTER_SPRITE_URLS).filter((id) => !priorityChars.includes(id));
  remaining.forEach((id, idx) => {
    window.setTimeout(() => {
      void loadCharacterSprite(id);
    }, 120 + idx * 55);
  });
}

/**
 * React hook that returns the transparent chroma-keyed cartoon portrait DataURL
 * for any character once ready (triggers a clean re-render when loaded).
 */
export function useCharacterPortrait(charId: string): string | null {
  const [url, setUrl] = useState<string | null>(
    () => spriteCache.get(charId)?.portraitDataUrl ?? null
  );

  useEffect(() => {
    const cached = spriteCache.get(charId);
    if (cached) {
      setUrl(cached.portraitDataUrl);
      return;
    }
    setUrl(null);
    let mounted = true;
    void loadCharacterSprite(charId).then((res) => {
      if (mounted && res) setUrl(res.portraitDataUrl);
    });
    const onUpdate = () => {
      const next = spriteCache.get(charId);
      if (mounted && next) setUrl(next.portraitDataUrl);
    };
    portraitListeners.add(onUpdate);
    return () => {
      mounted = false;
      portraitListeners.delete(onUpdate);
    };
  }, [charId]);

  return url;
}
