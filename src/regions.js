import centres from './assets/centres.json'
// Coordinates are approximate centres of the largest polygon in the bundled ECharts map.
// Keep the original API labels when a region has no equivalent on that map.
const aliases = {
  'South Korea': 'Korea',
  'North Korea': 'Dem. Rep. Korea',
  Czechia: 'Czech Rep.',
  'United States of America': 'United States',
  'Czech Republic': 'Czech Rep.',
  Laos: 'Lao PDR',
  'Dominican Republic': 'Dominican Rep.',
  'South Sudan': 'S. Sudan',
  'Bosnia & Herzegovina': 'Bosnia and Herz.',
  'Central African Republic': 'Central African Rep.',
  'Congo - Kinshasa': 'Dem. Rep. Congo',
  'Congo - Brazzaville': 'Congo',
  'Côte d’Ivoire': "Côte d'Ivoire",
  'North Macedonia': 'Macedonia',
  Türkiye: 'Turkey',
  Eswatini: 'Swaziland',
  Macau: 'Macao',
  'Hong Kong SAR China': 'Hong Kong',
  'Macao SAR China': 'Macao',
  中国香港: 'Hong Kong',
  中国台湾: 'Taiwan',
  中国澳门: 'Macao',
  澳门: 'Macao',
  香港: 'Hong Kong',
}
const labels = new Map(),
  keys = new Map(Object.entries(aliases))
if (typeof Intl.DisplayNames === 'function') {
  const zh = new Intl.DisplayNames('zh-CN', { type: 'region', fallback: 'none' })
  const en = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' })
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (const a of alphabet)
    for (const b of alphabet) {
      const name = en.of(a + b),
        local = zh.of(a + b)
      if (!name || !local) continue
      const id = keys.get(name) || name
      if (!Object.hasOwn(centres, id)) continue
      labels.set(id, local)
      keys.set(local, id)
      keys.set(a + b, id)
    }
}
export const mapName = (value) => keys.get(value) || value
export const regionLabel = (value) => labels.get(mapName(value)) || value
export const coordinates = (value) => {
  const id = mapName(value)
  return Object.hasOwn(centres, id) ? centres[id] : null
}
