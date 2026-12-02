export const savedCoords = {
    'mos': { cx: 648, cy: 345 }, 'sev': { cx: 723, cy: 540 }, 'ank': { cx: 738, cy: 634 },
    'con': { cx: 684, cy: 659 }, 'smy': { cx: 677, cy: 721 }, 'rum': { cx: 615, cy: 564 },
    'bre': { cx: 196, cy: 457 }, 'par': { cx: 255, cy: 468 }, 'bel': { cx: 286, cy: 418 },
    'hol': { cx: 314, cy: 388 }, 'kie': { cx: 360, cy: 383 }, 'den': { cx: 393, cy: 323 },
    'nwy': { cx: 389, cy: 214 }, 'swe': { cx: 472, cy: 252 }, 'edi': { cx: 237, cy: 255 },
    'lvp': { cx: 215, cy: 331 }, 'por': { cx: 37, cy: 601 }, 'ven': { cx: 380, cy: 561 },
    'nap': { cx: 452, cy: 690 }, 'stp': { cx: 619, cy: 251 }, 'war': { cx: 526, cy: 412 }
};

/** Координаты пешек в провинциях, где геометрический центр неудобен. */
export const armyUnitCenters = {
    swe: [453, 244],
    nwy: [416, 173],
    bre: [199, 485],
    por: [60, 574],
    sev: [839, 491],
};

/** Координаты флотов в морях и отдельных прибрежных провинциях. */
export const fleetUnitCenters = {
    swe: [443, 257],
    nwy: [400, 196],
    por: [58, 573],
    nwg: [366.0, 67.0],
    nao: [113.5, 132.0],
    mao: [74.6, 465.8],
    wes: [232.2, 696.2],
    lyo: [281.7, 612.8],
    tys: [382.5, 670.0],
    adr: [445.3, 612.3],
    bla: [744.3, 560.8],
    aeg: [602.8, 714.0],
    eas: [706.8, 749.8],
    ion: [467.8, 727.8],
    nth: [298.4, 282.4],
    hel: [341.4, 336.6],
    bal: [480, 310],
    bot: [534, 250],
};

export const straitMarkers = [
    { id: 'den', x: 375, y: 341, angle: 0, lengthScale: 0.64, label: 'Датские проливы · DEN' },
    { id: 'con', x: 629, y: 649, angle: -48, lengthScale: 1.49, label: 'Босфор и Дарданеллы · CON' },
];

/** Выбирает точку для подписи внутри SVG-контура. */
export function getBestLabelPoint(svg, path, box) {
  const svgPoint = svg.createSVGPoint();
  const length = path.getTotalLength();
  const boundary = [];
  const samples = Math.max(40, Math.min(180, Math.ceil(length / 3)));
  for (let i = 0; i < samples; i++) {
    const pt = path.getPointAtLength(length * i / samples);
    boundary.push({ x: pt.x, y: pt.y });
  }
  let best = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  let bestScore = -Infinity;
  // Ищем внутреннюю точку с наибольшим отступом от границ, предпочитая центр региона.
  const cols = 17, rows = 17;
  for (let ix = 1; ix < cols; ix++) {
    for (let iy = 1; iy < rows; iy++) {
      const x = box.x + box.width * ix / cols;
      const y = box.y + box.height * iy / rows;
      svgPoint.x = x; svgPoint.y = y;
      if (!path.isPointInFill(svgPoint)) continue;
      let minDist2 = Infinity;
      for (const edge of boundary) {
        const dx = x - edge.x, dy = y - edge.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < minDist2) minDist2 = d2;
      }
      const centerX = box.x + box.width / 2;
      const centerY = box.y + box.height / 2;
      const centerPenalty = Math.hypot((x - centerX) / Math.max(box.width, 1),
                                       (y - centerY) / Math.max(box.height, 1));
      // Уводим подпись от центрального квадрата юнита: предпочитаем
      // нижнюю часть региона и дополнительно поощряем удаление от центра.
      // При этом запас до границы остаётся главным критерием, чтобы текст
      // как можно реже пересекал соседние территории.
      const minDim = Math.min(box.width, box.height);
      const lowerTarget = box.y + box.height * 0.73;
      const lowerOffsetPenalty = Math.abs(y - lowerTarget) / Math.max(box.height, 1);
      const centerDistance = Math.hypot(x - (box.x + box.width / 2),
                                        y - (box.y + box.height / 2));
      const centerAvoidance = Math.min(centerDistance, minDim * 0.32) * 0.42;
      const score = Math.sqrt(minDist2)
        + centerAvoidance
        - centerPenalty * minDim * 0.025
        - lowerOffsetPenalty * minDim * 0.10;
      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
  }
  return best;
}
