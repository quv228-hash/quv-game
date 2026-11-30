/** @typedef {{type: 'army'|'fleet', color: string, entrySea?: string}} Unit */
/** @typedef {Record<string, Unit>} Units */
/** @typedef {{type: 'H'}|{type: 'M', to: string}|{type: 'S', supportUnit: string}|{type: 'SA', supportUnit: string, supportTo: string}} Order */
/** @typedef {Record<string, Order>} Orders */
/** @typedef {{units: Units, regionOwners: Record<string, string>, turn: number}} Position */
export {};