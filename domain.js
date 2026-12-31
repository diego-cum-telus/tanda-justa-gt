const batchFields = ['name', 'materials', 'labor', 'packing', 'units', 'rejects']
const costLabels = {
  materials: 'El costo de materiales',
  labor: 'El costo de mano de obra',
  packing: 'El costo de empaque',
}

function initial() {
  return {
    items: [
      {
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
      },
      {
        id: 'A2',
        name: 'Jabones de avena',
        materials: 6200,
        labor: 2800,
        packing: 1500,
        units: 18,
        rejects: 1,
        margin: 25,
        price: null,
        history: [],
      },
      {
        id: 'A3',
        name: 'Galletas de cacao',
        materials: 4100,
        labor: 2400,
        packing: 900,
        units: 24,
        rejects: 3,
        margin: 30,
        price: null,
        history: [],
      },
    ],
  }
}

function validateText(value, label) {
  if (typeof value !== 'string' || !value || value !== value.trim()) {
    throw new Error(label + ' es obligatorio y debe ir sin espacios al inicio ni al final.')
  }
}

function validateWhole(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(label + ' debe ser un número entero mayor o igual a cero.')
  }
}

function validateBatch(item) {
  validateText(item.name, 'El nombre')
  for (const [key, label] of Object.entries(costLabels)) {
    validateWhole(item[key], label)
  }
  validateWhole(item.units, 'El total de unidades')
  validateWhole(item.rejects, 'El número de unidades defectuosas')
  if (item.rejects >= item.units) {
    throw new Error('Debe quedar al menos una unidad apta para la venta.')
  }
  if (!Number.isInteger(item.margin) || item.margin < 0 || item.margin > 99) {
    throw new Error('El margen debe ser un número entero entre 0 y 99.')
  }
}

function minimumPrice(item) {
  const cost = BigInt(item.materials) + BigInt(item.labor) + BigInt(item.packing)
  const numerator = cost * 100n
  const denominator = BigInt(item.units - item.rejects) * BigInt(100 - item.margin)
  const price = Number((numerator + denominator - 1n) / denominator)
  if (!Number.isSafeInteger(price)) {
    throw new Error('El precio mínimo supera el valor permitido.')
  }
  return price
}

function apply(state, action) {
  switch (action?.type) {
    case 'add': {
      const item = action.item
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error('Ingresá los datos de la nueva tanda.')
      }
      validateText(item.id, 'El identificador')
      if (state.items.some((record) => record.id === item.id)) {
        throw new Error('Ya existe una tanda con ese identificador.')
      }
      validateBatch(item)
      if (item.price !== null || !Array.isArray(item.history) || item.history.length !== 0) {
        throw new Error('Una tanda nueva debe empezar sin precio ni revisiones.')
      }
      const batch = Object.fromEntries(batchFields.map((key) => [key, item[key]]))
      return {
        items: [
          ...state.items,
          { id: item.id, ...batch, margin: item.margin, price: null, history: [] },
        ],
      }
    }
    case 'price': {
      validateText(action.id, 'El identificador')
      const item = state.items.find((record) => record.id === action.id)
      if (!item) {
        throw new Error('No se encontró la tanda seleccionada.')
      }
      const edited = { ...item, margin: action.margin }
      for (const key of batchFields) {
        if (Object.prototype.hasOwnProperty.call(action, key)) {
          edited[key] = action[key]
        }
      }
      validateBatch(edited)
      const price = minimumPrice(edited)
      const revision = Object.fromEntries(batchFields.map((key) => [key, edited[key]]))
      const next = {
        ...edited,
        price,
        history: [...item.history, { ...revision, margin: edited.margin, price }],
      }
      return { items: state.items.map((record) => (record.id === item.id ? next : record)) }
    }
    default:
      throw new Error('No se reconoce esa acción.')
  }
}

module.exports = { initial, apply }
