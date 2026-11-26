// Ingredient groups a user can choose to avoid, with the label names they show
// up under on real products (Korean standard names + INCI). Matching is done on
// a normalized string (lowercase, no spaces / hyphens / brackets).

export const norm = (s) => String(s).toLowerCase().replace(/[\s\-_()[\],.·/]/g, '')

const any = (...subs) => (n) => subs.some((s) => n.includes(norm(s)))
const exact = (...names) => {
  const set = new Set(names.map(norm))
  return (n) => set.has(n)
}
const either = (...fns) => (n) => fns.some((f) => f(n))

export const AVOID_GROUPS = {
  paraben: {
    ko: '파라벤',
    en: 'Parabens',
    examples: '메틸파라벤, 프로필파라벤, 부틸파라벤',
    match: any('paraben', '파라벤'),
  },
  alcohol: {
    ko: '알코올(에탄올)',
    en: 'Alcohol (ethanol)',
    examples: '에탄올, 변성알코올, 아이소프로필알코올',
    // Drying alcohols only. Fatty alcohols (cetyl, cetearyl, stearyl…) are not included.
    match: exact(
      'alcohol', 'alcohol denat', 'alcoholdenat', 'sd alcohol', 'sd alcohol 40', 'ethanol', 'ethyl alcohol',
      'isopropyl alcohol', 'isopropanol', '알코올', '에탄올', '변성알코올', '에틸알코올', '아이소프로필알코올', '이소프로필알코올',
    ),
  },
  fragrance: {
    ko: '향료',
    en: 'Fragrance',
    examples: '향료, Parfum, Fragrance',
    match: either(exact('향료', '인공향료', '합성향료', 'fragrance', 'parfum', 'perfume', 'aroma'), any('fragrance', 'parfum')),
  },
  allergen: {
    ko: '알레르기 유발 향료 성분',
    en: 'Fragrance allergens',
    examples: '리모넨, 리날룰, 시트랄, 제라니올',
    // EU labelled fragrance allergens (the original 26 list).
    match: exact(
      'limonene', 'linalool', 'citral', 'geraniol', 'citronellol', 'eugenol', 'isoeugenol', 'coumarin', 'farnesol',
      'benzyl alcohol', 'benzyl benzoate', 'benzyl salicylate', 'benzyl cinnamate', 'cinnamal', 'cinnamyl alcohol',
      'amyl cinnamal', 'amylcinnamyl alcohol', 'hexyl cinnamal', 'hydroxycitronellal', 'anise alcohol', 'methyl 2-octynoate',
      'alpha-isomethyl ionone', 'butylphenyl methylpropional', 'hydroxyisohexyl 3-cyclohexene carboxaldehyde',
      'evernia prunastri extract', 'evernia furfuracea extract',
      '리모넨', '리날룰', '시트랄', '제라니올', '시트로넬올', '유제놀', '아이소유제놀', '이소유제놀', '쿠마린', '파네솔',
      '벤질알코올', '벤질벤조에이트', '벤질살리실레이트', '벤질신나메이트', '신남알', '신나밀알코올', '아밀신남알',
      '아밀신나밀알코올', '헥실신남알', '하이드록시시트로넬알', '아니스알코올', '메틸2-옥티노에이트',
      '알파-아이소메틸아이오논', '부틸페닐메틸프로피오날', '참나무이끼추출물', '나무이끼추출물',
    ),
  },
  silicone: {
    ko: '실리콘',
    en: 'Silicones',
    examples: '다이메티콘, 사이클로펜타실록세인, 페닐트라이메티콘',
    match: (n) =>
      /(cone|conol|siloxane|silane|silsesquioxane)$/.test(n) ||
      /(메티콘|메치콘|실록세인|실록산|실레인|실세스퀴옥세인)/.test(n) ||
      n.includes('dimethicone') || n.includes('다이메티콘') || n.includes('디메치콘'),
  },
  sulfate: {
    ko: '설페이트 계면활성제',
    en: 'Sulfates (SLS/SLES)',
    examples: '소듐라우릴설페이트, 소듐라우레스설페이트',
    match: any(
      'laurylsulfate', 'laurethsulfate', 'myrethsulfate', 'cocosulfate', 'cetearylsulfate', 'laurylsulphate', 'laurethsulphate',
      '라우릴설페이트', '라우레스설페이트', '미레스설페이트', '코코설페이트', '라우릴황산', '라우레스황산',
    ),
  },
  mineralOil: {
    ko: '미네랄오일·석유계',
    en: 'Mineral oil / petrolatum',
    examples: '미네랄오일, 페트롤라툼, 파라핀',
    match: either(
      any('mineraloil', 'paraffinumliquidum', 'petrolatum', 'microcrystallinewax', '미네랄오일', '페트롤라툼', '바세린', '유동파라핀', '마이크로크리스탈린왁스'),
      exact('paraffin', '파라핀', 'liquid paraffin'),
    ),
  },
  talc: {
    ko: '탈크',
    en: 'Talc',
    examples: '탈크',
    match: exact('talc', '탈크'),
  },
  phenoxyethanol: {
    ko: '페녹시에탄올',
    en: 'Phenoxyethanol',
    examples: '페녹시에탄올',
    match: any('phenoxyethanol', '페녹시에탄올'),
  },
  formaldehyde: {
    ko: '포름알데하이드 방출 보존제',
    en: 'Formaldehyde releasers',
    examples: 'DMDM하이단토인, 이미다졸리디닐우레아',
    match: any(
      'dmdmhydantoin', 'imidazolidinylurea', 'diazolidinylurea', 'quaternium15', 'sodiumhydroxymethylglycinate', 'bronopol',
      '2bromo2nitropropane13diol', 'formaldehyde', 'methenamine',
      '디엠디엠하이단토인', 'dmdm하이단토인', '이미다졸리디닐우레아', '다이아졸리디닐우레아', '디아졸리디닐우레아',
      '쿼터늄15', '소듐하이드록시메틸글리시네이트', '브로노폴', '포름알데하이드', '폼알데하이드', '메텐아민',
    ),
  },
  antioxidant: {
    ko: 'BHT·BHA (합성 산화방지제)',
    en: 'BHT / BHA',
    examples: '부틸하이드록시톨루엔, 부틸하이드록시아니솔',
    match: either(
      exact('bht', 'bha'),
      any('butylatedhydroxytoluene', 'butylatedhydroxyanisole', '부틸하이드록시톨루엔', '부틸하이드록시아니솔', '디부틸하이드록시톨루엔', '다이부틸하이드록시톨루엔'),
    ),
  },
  tea: {
    ko: '트라이에탄올아민',
    en: 'Triethanolamine (TEA)',
    examples: '트라이에탄올아민',
    match: either(exact('tea'), any('triethanolamine', '트라이에탄올아민', '트리에탄올아민')),
  },
  peg: {
    ko: 'PEG (폴리에틸렌글라이콜)',
    en: 'PEGs',
    examples: '피이지-100스테아레이트, PEG-40',
    match: (n) => /^peg\d/.test(n) || /^피이지\d/.test(n) || n.includes('polyethyleneglycol') || n.includes('폴리에틸렌글라이콜'),
  },
  chemicalSunscreen: {
    ko: '화학적 자외선차단제',
    en: 'Chemical UV filters',
    examples: '옥시벤존, 에틸헥실메톡시신나메이트, 호모살레이트',
    match: any(
      'oxybenzone', 'benzophenone3', 'ethylhexylmethoxycinnamate', 'octinoxate', 'homosalate', 'octocrylene', 'avobenzone',
      'butylmethoxydibenzoylmethane', 'ethylhexylsalicylate', 'octisalate',
      '옥시벤존', '벤조페논3', '에틸헥실메톡시신나메이트', '에칠헥실메톡시신나메이트', '옥티녹세이트', '호모살레이트', '옥토크릴렌',
      '아보벤존', '부틸메톡시디벤조일메탄', '부틸메톡시다이벤조일메테인', '에틸헥실살리실레이트', '에칠헥실살리실레이트',
    ),
  },
  tarColor: {
    ko: '타르색소',
    en: 'Synthetic (tar) colorants',
    examples: '적색202호, 황색4호, CI 15850',
    // Mineral pigments (iron oxides CI 774xx, titanium dioxide CI 77891, mica) are not tar dyes.
    match: (n) =>
      /(적색|황색|청색|녹색|자색|등색|흑색)제?\d+호/.test(n) ||
      /^(fd&c|d&c)/.test(n) ||
      (/^ci\d{5}/.test(n) && !/^ci77\d{3}/.test(n)),
  },
  triclosan: {
    ko: '트리클로산',
    en: 'Triclosan',
    examples: '트리클로산',
    match: any('triclosan', '트리클로산', '트라이클로산'),
  },
  retinoid: {
    ko: '레티놀류 (임신 중 주의)',
    en: 'Retinoids',
    examples: '레티놀, 레티닐팔미테이트',
    match: any('retinol', 'retinyl', 'retinal', 'retinoate', '레티놀', '레티닐', '레티날'),
  },
}

export const AVOID_KEYS = Object.keys(AVOID_GROUPS)

export function avoidLabel(key, lang) {
  if (key.startsWith('custom:')) return key.slice(7)
  const g = AVOID_GROUPS[key]
  if (!g) return key
  return lang === 'ko' ? g.ko : g.en
}

/**
 * Which of the user's avoided groups appear in a product's ingredient list.
 * Returns [{ key, found: ['메틸파라벤', ...] }].
 */
export function findAvoided(ingredients = [], avoid = []) {
  const out = []
  for (const key of avoid) {
    let test
    if (key.startsWith('custom:')) {
      const q = norm(key.slice(7))
      test = (n) => q && n.includes(q)
    } else {
      test = AVOID_GROUPS[key]?.match
    }
    if (!test) continue
    const found = ingredients.filter((name) => test(norm(name)))
    if (found.length) out.push({ key, found })
  }
  return out
}
