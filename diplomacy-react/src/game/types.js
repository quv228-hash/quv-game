/** @typedef {{type: 'army'|'fleet', color: string, entrySea?: string, breakthroughTurn?: number, conversion?: {completesAt: number}}} Unit */
/** @typedef {Record<string, Unit>} Units */
/** @typedef {{type: 'H'}|{type: 'C'}|{type: 'M', to: string}|{type: 'S', supportUnit: string}|{type: 'SA', supportUnit: string, supportTo: string}} Order */
/** @typedef {Record<string, Order>} Orders */
/** @typedef {{units: Units, regionOwners: Record<string, string>, turn: number, winner?: string, lossPenalties?: Record<string, number[]>, pendingArmies?: Record<string, {color: string, readyAt: number}>}} Position */
export {};