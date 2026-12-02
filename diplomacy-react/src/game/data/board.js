export const supplyCenters = [
    'stp', 'mos', 'sev', 'war', 'bud', 'vie', 'tri', 'ven', 'rom', 'nap',
    'ser', 'rum', 'bul', 'gre', 'con', 'smy', 'ank', 'mun', 'ber', 'kie',
    'den', 'swe', 'nwy', 'hol', 'bel', 'mar', 'par', 'bre', 'spa', 'por',
    'lon', 'lvp', 'edi', 'tun'
];

// Прибрежные провинции (флот может здесь стоять)
export const coastalProvinces = new Set([
    'arm', 'ank', 'sev', 'rum', 'bul', 'con', 'smy', 'syr', 'gre', 'alb',
    'tri', 'ven', 'apu', 'nap', 'rom', 'tus', 'pie', 'mar', 'spa', 'por',
    'alg', 'tun', 'bre', 'gas', 'pic', 'bel', 'hol', 'kie', 'den', 'nwy',
    'swe', 'fin', 'lvn', 'stp', 'pru', 'ber', 'wal', 'lon', 'lvp', 'yor',
    'edi', 'cly'
]);

// Морские провинции (только для флотов)
export const seaProvinces = new Set([
    'bla', 'aeg', 'eas', 'ion', 'adr', 'tys', 'wes', 'lyo', 'mao',
    'eng_2', 'iri', 'nao', 'nwg', 'hel', 'nth', 'bal', 'bot'
]);

// Провинции с проливами: флот может выйти в любое прилегающее море.
export const straitProvinces = new Set(['con', 'den']);

// Соседство морей и выходы из морей на побережье для флотов.
// eng_2 и bal — внутренние ID соответствующих морей на SVG-карте.
export const seaAdjacencies = {
    bla: ['sev', 'aeg'], aeg: ['bla', 'eas', 'ion'], eas: ['aeg', 'ion'], ion: ['eas', 'adr', 'tys', 'aeg'],
    adr: ['ion'], tys: ['ion', 'wes', 'lyo'], wes: ['lyo', 'tys', 'mao'], lyo: ['tys', 'wes'],
    mao: ['wes', 'iri', 'eng_2', 'nao'], eng_2: ['mao', 'iri', 'nth'], iri: ['eng_2', 'mao', 'nao'],
    nao: ['nwg', 'mao', 'iri'], nwg: ['nth', 'nao'], nth: ['hel', 'eng_2', 'nwg'], hel: ['nth', 'bal'],
    bal: ['hel', 'bot'], bot: ['bal']
};
export const seaCoasts = {
    bla: ['rum', 'sev', 'arm', 'ank', 'con', 'bul'], eas: ['syr', 'smy'],
    aeg: ['smy', 'con', 'bul', 'gre'], ion: ['gre', 'alb', 'nap', 'apu', 'tun'],
    adr: ['apu', 'ven', 'tri', 'alb'], tys: ['nap', 'rom', 'tus', 'tun'],
    wes: ['tun', 'alg', 'spa'], lyo: ['mar', 'pie', 'tus', 'spa'],
    mao: ['spa', 'por', 'alg', 'gas', 'bre'], iri: ['wal', 'lvp'],
    eng_2: ['bre', 'pic', 'wal', 'lon', 'bel'], nao: ['cly', 'lvp'],
    nwg: ['nwy', 'stp', 'cly', 'edi'], nth: ['edi', 'yor', 'lon', 'bel', 'hol', 'den', 'nwy'],
    hel: ['hol', 'kie', 'den'], bal: ['den', 'kie', 'ber', 'pru', 'lvn', 'swe'],
    bot: ['stp', 'lvn', 'fin', 'swe']
};


export const uselessProvinces = new Set([
    'swh', 'cor', 'sar', 'hz', 'sic', 'cip', 'irl'
]);

// ============ СОСЕДИ (для стрелок и приказов) ============
// Только суша → суша (для пешек). Моря пока не подключены.
export const adjacencies = {
    // Турция / Ближний Восток
    'syr': ['arm', 'smy'],
    'arm': ['syr', 'smy', 'ank', 'sev'],
    'ank': ['arm', 'smy', 'con'],
    'smy': ['syr', 'arm', 'ank', 'con'],
    'con': ['smy', 'ank', 'bul'],

    // Балканы
    'bul': ['rum', 'ser', 'gre', 'con'],
    'gre': ['bul', 'ser', 'alb'],
    'alb': ['gre', 'ser', 'tri'],
    'ser': ['bul', 'gre', 'alb', 'tri', 'bud', 'rum'],
    'rum': ['sev', 'ukr', 'gal', 'bud', 'ser', 'bul'],

    // Австрия
    'bud': ['rum', 'ser', 'tri', 'vie', 'gal'],
    'vie': ['bud', 'tri', 'tyr', 'boh', 'gal'],
    'tri': ['alb', 'ser', 'bud', 'vie', 'tyr', 'ven'],
    'tyr': ['vie', 'tri', 'ven', 'pie', 'mun', 'boh'],
    'boh': ['gal', 'sil', 'vie', 'tyr', 'mun'],
    'gal': ['ukr', 'rum', 'bud', 'vie', 'boh', 'sil', 'war'],

    // Россия
    'ukr': ['rum', 'sev', 'mos', 'war', 'gal'],
    'sev': ['arm', 'rum', 'ukr', 'mos'],
    'mos': ['sev', 'ukr', 'war', 'lvn', 'stp'],
    'stp': ['mos', 'lvn', 'fin', 'nwy'],
    'lvn': ['stp', 'mos', 'war', 'pru'],
    'war': ['mos', 'ukr', 'gal', 'sil', 'pru', 'lvn'],

    // Германия / Скандинавия
    'sil': ['war', 'gal', 'boh', 'mun', 'ber', 'pru'],
    'pru': ['lvn', 'war', 'sil', 'ber'],
    'fin': ['stp', 'swe', 'nwy'],
    'swe': ['fin', 'nwy', 'den'],
    'den': ['kie', 'swe'],
    'nwy': ['fin', 'swe', 'stp'],
    'ber': ['pru', 'sil', 'mun', 'kie'],
    'kie': ['hol', 'ruh', 'mun', 'ber', 'den'],
    'mun': ['kie', 'ber', 'sil', 'boh', 'tyr', 'bur', 'ruh'],
    'ruh': ['mun', 'kie', 'hol', 'bel', 'bur'],

    // Италия
    'ven': ['tri', 'tyr', 'pie', 'tus', 'rom', 'apu'],
    'apu': ['ven', 'rom', 'nap'],
    'nap': ['apu', 'rom'],
    'rom': ['nap', 'apu', 'ven', 'tus'],
    'tus': ['pie', 'ven', 'rom'],
    'pie': ['tyr', 'ven', 'tus', 'mar'],

    // Франция / Иберия / С.Африка
    'mar': ['pie', 'bur', 'gas', 'spa'],
    'bur': ['mar', 'gas', 'par', 'pic', 'bel', 'ruh', 'mun'],
    'hol': ['kie', 'ruh', 'bel'],
    'bel': ['ruh', 'bur', 'hol', 'pic'],
    'pic': ['bel', 'bur', 'par', 'bre'],
    'bre': ['pic', 'par', 'gas'],
    'par': ['bur', 'pic', 'bre', 'gas'],
    'gas': ['bur', 'par', 'bre', 'mar', 'spa'],
    'spa': ['gas', 'mar', 'por', 'alg'],
    'por': ['spa'],
    'alg': ['spa', 'tun'],
    'tun': ['alg'],

    // Англия
    'lon': ['yor', 'wal'],
    'yor': ['lon', 'lvp', 'edi', 'wal'],
    'wal': ['lon', 'yor', 'lvp'],
    'lvp': ['yor', 'wal', 'edi', 'cly'],
    'edi': ['yor', 'lvp', 'cly'],
    'cly': ['edi', 'lvp']
};

export const homeCenters = {
    '#e74c3c': ['mos', 'stp', 'sev', 'war'],      // Россия
    '#f39c12': ['bud', 'vie', 'tri'],             // Австрия
    '#2ecc71': ['con', 'ank', 'smy'],             // Турция
    '#8b5a2b': ['ber', 'kie', 'mun'],             // Германия
    '#e056a0': ['lon', 'lvp', 'edi'],             // Англия
    '#9b59b6': ['par', 'bre', 'mar'],             // Франция
    '#1abc9c': ['rom', 'nap', 'ven']              // Италия
};
