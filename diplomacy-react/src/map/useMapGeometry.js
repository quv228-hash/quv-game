import { useLayoutEffect, useRef, useState } from 'react';
import { getBestLabelPoint } from './geometry.js';

/** Измеряет неизменяемые SVG-контуры после первого рендера карты. */
export function useMapGeometry() {
  const svgRef = useRef(null);
  const [geometry, setGeometry] = useState({});
  useLayoutEffect(() => {
    const svg = svgRef.current;
    const entries = Array.from(svg.querySelectorAll('path[data-province]'), path => {
      const box = path.getBBox();
      const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      const label = box.width && box.height ? getBestLabelPoint(svg, path, box) : null;
      const fontSize = Math.max(6, Math.min(11, box.width / 3.2, box.height / 1.55));
      return [path.id, { center, label, fontSize }];
    });
    setGeometry(Object.fromEntries(entries));
  }, []);
  return [svgRef, geometry];
}