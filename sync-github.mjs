import { snapshot } from './github-data.mjs'
const data = await snapshot(true)
console.log(
  data.first,
  data.last,
  data.counts.reduce((a, b) => a + b, 0),
  'contributions',
  data.pushes?.length,
  'recent pushes',
)
