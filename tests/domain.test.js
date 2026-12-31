const test = require('node:test')
const assert = require('node:assert/strict')
const { initial, apply } = require('../domain')

test('prepara las tandas iniciales y calcula el precio con la acción exacta', () => {
  const state = initial()
  assert.ok(state.items.length >= 3)
  assert.deepEqual(state.items[0], {
    id: 'A1',
    name: 'Velas de miel',
    materials: 8000,
    labor: 3000,
    packing: 1000,
    units: 12,
    rejects: 2,
    margin: 20,
    price: null,
    history: [],
  })
  const result = apply(state, { type: 'price', id: 'A1', margin: 20 })
  assert.equal(result.items[0].price, 1500)
  assert.equal(result.items[0].history[0].price, 1500)
})

test('rechaza entradas inválidas sin ajustar valores', () => {
  const state = initial()
  const price = (changes) => apply(state, { type: 'price', id: 'A1', margin: 20, ...changes })
  for (const margin of [-1, 100, 0.5, NaN, Infinity, '20']) {
    assert.throws(() => price({ margin }), /margen/)
  }
  assert.throws(() => price({ materials: -1 }), /materiales/)
  assert.throws(() => price({ rejects: 12 }), /unidad apta/)
  assert.throws(() => price({ id: 'A4' }), /encontró/)
  assert.throws(() => apply(state, { type: 'delete' }), /acción/)
})

test('redondea hacia arriba y admite los límites del margen y el costo cero', () => {
  const state = initial()
  const price = (changes) => apply(state, { type: 'price', id: 'A1', ...changes }).items[0].price
  assert.equal(price({ margin: 0, units: 11 }), 1334)
  assert.equal(price({ margin: 99 }), 120000)
  assert.equal(price({ margin: 99, materials: 0, labor: 0, packing: 0 }), 0)
  assert.equal(
    price({
      margin: 0,
      units: 1,
      rejects: 0,
      materials: Number.MAX_SAFE_INTEGER,
      labor: 0,
      packing: 0,
    }),
    Number.MAX_SAFE_INTEGER,
  )
})

test('guarda revisiones sucesivas sin cambiar el estado anterior ni otras tandas', () => {
  const state = initial()
  const first = apply(state, { type: 'price', id: 'A1', margin: 20 })
  const second = apply(first, { type: 'price', id: 'A1', margin: 25, packing: 1500 })
  assert.notStrictEqual(first, state)
  assert.notStrictEqual(first.items, state.items)
  assert.strictEqual(second.items[1], state.items[1])
  assert.deepEqual(state.items[0].history, [])
  assert.equal(first.items[0].history.length, 1)
  assert.deepEqual(
    second.items[0].history.map((revision) => revision.packing),
    [1000, 1500],
  )
  assert.deepEqual(
    second.items[0].history.map((revision) => revision.price),
    [1500, 1667],
  )
})

test('agrega una tanda completa con valores cero y detecta duplicados o datos incompletos', () => {
  const state = initial()
  const item = {
    id: 'A4',
    name: 'Bolsas de manta',
    materials: 0,
    labor: 3500,
    packing: 0,
    units: 8,
    rejects: 0,
    margin: 0,
    price: null,
    history: [],
  }
  const added = apply(state, { type: 'add', item })
  assert.deepEqual(added.items[3], item)
  assert.notStrictEqual(added.items[3].history, item.history)
  assert.equal(state.items.length, 3)
  assert.throws(() => apply(added, { type: 'add', item }), /identificador/)
  assert.throws(
    () => apply(state, { type: 'add', item: { ...item, name: ' Sin recortar ' } }),
    /nombre/,
  )
  assert.throws(() => apply(state, { type: 'add', item: { ...item, price: 0 } }), /sin precio/)
  assert.throws(() => apply(state, { type: 'add', item: { ...item, packing: undefined } }), /empaque/)
})
