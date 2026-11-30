import { useId } from 'react';
import provinces from '../../map/provinces.json';
import { fleetSeaCenters, savedCoords } from '../../map/geometry.js';
import { useMapGeometry } from '../../map/useMapGeometry.js';
import { supplyCenters } from '../../game/data/board.js';
import { getLegalMoves } from '../../game/rules/movement.js';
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
              x={(supply?.cx ?? center.x) - 5} y={(supply?.cy ?? center.y) - 5} width="10" height="10"
              fill="none" stroke="black" strokeWidth="3" strokeLinejoin="round" />}
          </g>
        );
      })}
    </g>
  );
}

/** Возвращает координаты фигуры или конца стрелки с учётом типа юнита. */
function unitPoint(geometry, id, type) {
  const sea = type === 'fleet' && fleetSeaCenters[id];
  return sea ? { x: sea[0], y: sea[1] } : geometry[id]?.center;
}

/** Отображает фигуры поверх географии карты. */
function Units({ geometry, units }) {
  return (
    <g className={styles.units}>
      {Object.entries(units).map(([id, unit]) => {
        const point = unitPoint(geometry, id, unit.type);
        if (!point) return null;
        const { x, y } = point;
        const props = { fill: unit.color, className: styles.unit, 'data-region': id };
        return unit.type === 'army'
          ? <circle key={id} {...props} cx={x} cy={y} r="10" />
          : <polygon key={id} {...props} points={`${x},${y - 12} ${x - 11},${y + 10} ${x + 11},${y + 10}`} />;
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
        <marker id={`${marker}-move`} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill="#2ecc71" />
        </marker>
        <marker id={`${marker}-support`} markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill="#3498db" />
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

/** Показывает интерактивную карту и текущее сообщение игры. */
export default function Board({ state, onProvinceClick }) {
  const [svgRef, geometry] = useMapGeometry();
  return (
    <main className={styles.board} data-map-mode={state.mapMode}>
      <svg ref={svgRef} className={styles.map} width="913" height="786" viewBox="0 0 913 786" aria-label="Карта Европы">
        {provinces.map(group => <ProvinceGroup key={group.id} group={group} geometry={geometry}
          owners={state.position.regionOwners} selected={state.selected} onProvinceClick={onProvinceClick} />)}
        {state.mapMode === 'name' && (
          <g className={styles.labels}>
            {Object.entries(geometry).map(([id, { label, fontSize }]) => label && (
              <text key={id} x={label.x} y={label.y} fontSize={fontSize} textAnchor="middle" dominantBaseline="central">
                {id === 'eng_2' ? 'LAM' : id === 'hol' ? 'NID' : id}
              </text>
            ))}
          </g>
        )}
        <Units geometry={geometry} units={state.position.units} />
        <Arrows geometry={geometry} state={state} />
      </svg>
      <div className={styles.status} role="status">{state.status}</div>
    </main>
  );
}