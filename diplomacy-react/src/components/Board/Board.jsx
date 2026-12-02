import { countries } from '../../game/data/countries.js';
import { useId } from 'react';
import provinces from '../../map/provinces.json';
import { armyUnitCenters, fleetUnitCenters, savedCoords, straitMarkers } from '../../map/geometry.js';
import { useMapGeometry } from '../../map/useMapGeometry.js';
import { seaProvinces, supplyCenters } from '../../game/data/board.js';
import { isEncircled } from '../../game/rules/encirclement.js';
import { getLegalMoves } from '../../game/rules/movement.js';
import MapSurface from './MapSurface.jsx';
import styles from './Board.module.css';

const supplyIds = new Set(supplyCenters);

/** Отображает группы карты в исходном порядке наложения SVG. */
function ProvinceGroup({ group, geometry, owners, selected, onProvinceClick, terrain }) {
  const kind = ['sea', 'useless'].includes(group.id) ? group.id : terrain;
  return (
    <g id={group.id} data-terrain={kind}>
      {group.children.map(node => {
        if (node.children) return (
          <ProvinceGroup key={node.id} group={node} geometry={geometry} owners={owners}
            selected={selected} onProvinceClick={onProvinceClick} terrain={kind} />
        );
        const center = geometry[node.id]?.center;
        const supply = savedCoords[node.id];
        return (
          <g key={node.id}>
            <path id={node.id} data-province={node.id} d={node.d} stroke="black" strokeWidth="3"
              className={selected === node.id ? styles.highlight : undefined}
              style={owners[node.id] ? { fill: owners[node.id] } : undefined}
              onClick={kind === 'useless' ? undefined : () => onProvinceClick(node.id)} />
            {center && supplyIds.has(node.id) && <rect className={styles.supply}
              x={(supply?.cx ?? center.x) - 5} y={(supply?.cy ?? center.y) - 5}
              width="10" height="10" rx="1.5" />}
          </g>
        );
      })}
    </g>
  );
}

/** Возвращает координаты фигуры или конца стрелки с учётом типа юнита. */
function unitPoint(geometry, id, type) {
  const offset = (type === 'fleet' ? fleetUnitCenters : armyUnitCenters)[id];
  return offset ? { x: offset[0], y: offset[1] } : geometry[id]?.center;
}

/** Отображает фигуры поверх географии карты. */
function Units({ geometry, position }) {
  return (
    <g className={styles.units}>
      {Object.entries(position.units).map(([id, unit]) => {
        const point = unitPoint(geometry, id, unit.type);
        if (!point) return null;
        const { x, y } = point;
        const encircled = isEncircled(position, id);
        const unitClass = [styles.unit, unit.conversion && styles.converting].filter(Boolean).join(' ');
        const props = { fill: unit.color, className: unitClass, 'data-region': id };
        return (
          <g key={id}>
            {unit.type === 'army' ? (
              <>
                <circle {...props} cx={x} cy={y} r="10" />
                <ellipse className={styles.unitSheen} cx={x - 2} cy={y - 4} rx="4.3" ry="2.1" />
              </>
            ) : (
              <>
                <polygon {...props} points={`${x},${y - 12} ${x - 11},${y + 10} ${x + 11},${y + 10}`} />
                <path className={styles.fleetSheen} d={`M${x - 4} ${y + 1}L${x} ${y - 7}L${x + 4} ${y + 1}`} />
              </>
            )}
            {encircled && <circle className={styles.encircled} cx={x} cy={y} r="15" />}
          </g>
        );
      })}
    </g>
  );
}

/** Рисует подсказки соседства и уже отданные приказы. */
function Arrows({ geometry, state }) {
  const marker = useId();
  const { position: { units }, orders, selected, orderMode } = state;
  function line(from, to, kind) {
    const fromType = units[from]?.type;
    const toType = kind === 'support' ? units[to]?.type : fromType;
    const start = unitPoint(geometry, from, fromType);
    const end = unitPoint(geometry, to, toType);
    if (!start || !end) return null;
    return <line key={`${kind}-${from}-${to}`} className={styles[kind]}
      x1={start.x} y1={start.y} x2={end.x} y2={end.y}
      markerEnd={kind === 'neighbor' ? undefined : `url(#${marker}-${kind})`} />;
  }
  return (
    <g className={styles.arrows}>
      <defs>
        <marker id={`${marker}-move`} markerWidth="14" markerHeight="10" viewBox="0 0 10 7" markerUnits="userSpaceOnUse" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" className={styles.moveHead} />
        </marker>
        <marker id={`${marker}-support`} markerWidth="14" markerHeight="10" viewBox="0 0 10 7" markerUnits="userSpaceOnUse" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" className={styles.supportHead} />
        </marker>
      </defs>
      {Object.entries(orders).map(([from, order]) => {
        if (order.type === 'M') return line(from, order.to, 'move');
        if (order.type === 'S' || order.type === 'SA') return line(from, order.supportUnit, 'support');
        return null;
      })}
      {selected && orderMode === 'move' &&
        getLegalMoves(selected, units[selected]).map(to => line(selected, to, 'neighbor'))}
    </g>
  );
}

/** Помечает проливы так, чтобы знак не перехватывал клики карты. */
function Straits() {
  const clip = useId();
  const waves = 'M-13 -2q3.25-2.8 6.5 0t6.5 0t6.5 0t6.5 0 M-13 3q3.25-2.8 6.5 0t6.5 0t6.5 0t6.5 0';
  return (
    <g className={styles.straits}>
      <defs>
        {straitMarkers.map(({ id }) => (
          <clipPath key={id} id={`${clip}-${id}`}>
            <use href={`#${id}`} />
          </clipPath>
        ))}
      </defs>
      {straitMarkers.map(({ id, x, y, angle, lengthScale, label }) => (
        <g key={id} role="img" aria-label={label} data-strait={id} clipPath={`url(#${clip}-${id})`}>
          <title>{label}</title>
          <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${lengthScale} 1)`}>
            <path className={styles.straitHalo} d={waves} />
            <path className={styles.straitWaves} d={waves} />
          </g>
        </g>
      ))}
    </g>
  );
}

/** Показывает интерактивную карту и текущее сообщение игры. */
export default function Board({ state, onProvinceClick }) {
  const [svgRef, geometry] = useMapGeometry();
  const surface = useId();
  const winner = countries.find(country => country.color === state.position.winner);
  return (
    <main className={styles.board} data-map-mode={state.mapMode}>
      <svg ref={svgRef} className={styles.map} width="913" height="786" viewBox="0 0 913 786"
        style={{ '--ocean-fill': `url(#${surface}-ocean)` }} aria-label="Карта Европы">
        {provinces.map(group => <ProvinceGroup key={group.id} group={group} geometry={geometry}
          owners={state.position.regionOwners} selected={state.selected} onProvinceClick={onProvinceClick} />)}
        <MapSurface id={surface} />
        {state.mapMode === 'name' && (
          <g className={styles.labels}>
            {Object.entries(geometry).map(([id, { label, fontSize }]) => label && (
              <text key={id} data-sea={seaProvinces.has(id) || undefined} x={label.x} y={label.y} fontSize={fontSize} textAnchor="middle" dominantBaseline="central">
                {id === 'eng_2' ? 'LAM' : id === 'hol' ? 'NID' : id}
              </text>
            ))}
          </g>
        )}
        <Straits />
        <Units geometry={geometry} position={state.position} />
        <Arrows geometry={geometry} state={state} />
      </svg>
      {winner ? (
        <div className={styles.winner} role="status">Игрок «{winner.name}» победил!</div>
      ) : <div className={styles.status} role="status">{state.status}</div>}
    </main>
  );
}