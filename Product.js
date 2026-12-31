import React, { useState } from 'react'
import { Text, View } from 'react-native'
import { C, Hero, Card, Title, Note, Line, Button, Row, Field, Icon } from './ui'

const { apply } = require('./domain')

const fields = [
  { key: 'name', label: 'Nombre de la tanda', keyboard: 'default' },
  { key: 'materials', label: 'Materiales (Q)', keyboard: 'decimal-pad' },
  { key: 'labor', label: 'Mano de obra (Q)', keyboard: 'decimal-pad' },
  { key: 'packing', label: 'Empaque (Q)', keyboard: 'decimal-pad' },
  { key: 'units', label: 'Unidades producidas', keyboard: 'number-pad' },
  { key: 'rejects', label: 'Unidades defectuosas', keyboard: 'number-pad' },
  { key: 'margin', label: 'Margen bruto (%)', keyboard: 'number-pad' },
]

function decimalAmount(cents) {
  const amount = BigInt(cents)
  return (amount / 100n).toString() + '.' + (amount % 100n).toString().padStart(2, '0')
}

function quetzales(cents) {
  return 'Q' + decimalAmount(cents)
}

function totalCost(batch) {
  return BigInt(batch.materials) + BigInt(batch.labor) + BigInt(batch.packing)
}

function makeDraft(item) {
  return item
    ? {
        name: item.name,
        materials: decimalAmount(item.materials),
        labor: decimalAmount(item.labor),
        packing: decimalAmount(item.packing),
        units: String(item.units),
        rejects: String(item.rejects),
        margin: String(item.margin),
      }
    : { name: '', materials: '', labor: '', packing: '', units: '', rejects: '0', margin: '20' }
}

function readNumber(value, label, isMoney) {
  const input = value.trim()
  if (!input) {
    throw new Error('Ingresá el valor de «' + label + '».')
  }
  const pattern = isMoney ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/
  if (!pattern.test(input)) {
    const requirement = isMoney ? 'un monto con hasta dos decimales' : 'un número entero'
    throw new Error('En «' + label + '», ingresá ' + requirement + ' mayor o igual a cero.')
  }
  const [whole, fraction = ''] = input.split(/[.,]/)
  const number = isMoney ? Number(whole + fraction.padEnd(2, '0')) : Number(whole)
  if (!Number.isSafeInteger(number)) {
    throw new Error('El valor de «' + label + '» es demasiado grande.')
  }
  return number
}

function readDraft(draft) {
  const name = draft.name.trim()
  if (!name) {
    throw new Error('Ingresá el nombre de la tanda.')
  }
  const values = { name }
  for (const { key, label, keyboard } of fields.slice(1)) {
    values[key] = readNumber(draft[key], label, keyboard === 'decimal-pad')
  }
  return values
}

function nextId(items) {
  const ids = new Set(items.map((item) => item.id))
  let number = 1
  while (ids.has('A' + number)) {
    number += 1
  }
  return 'A' + number
}

function Metric({ label, value }) {
  return (
    <Line>
      <Note>{label}</Note>
      <Text style={{ color: C.ink, fontSize: 15, fontWeight: '700' }}>{value}</Text>
    </Line>
  )
}

function BatchMetrics({ batch }) {
  return (
    <Card>
      <Title>Producción y costos</Title>
      <Metric label="Unidades aptas para la venta" value={batch.units - batch.rejects} />
      <Metric label="Unidades producidas" value={batch.units} />
      <Metric label="Unidades defectuosas" value={batch.rejects} />
      <Metric label="Materiales" value={quetzales(batch.materials)} />
      <Metric label="Mano de obra" value={quetzales(batch.labor)} />
      <Metric label="Empaque" value={quetzales(batch.packing)} />
      <Metric label="Costo total" value={quetzales(totalCost(batch))} />
      <Metric label="Margen bruto objetivo" value={batch.margin + '%'} />
    </Card>
  )
}

function DraftFields({ draft, update }) {
  return fields.map(({ key, label, keyboard }) => (
    <Field
      key={key}
      label={label}
      value={draft[key]}
      onChangeText={(value) => update(key, value)}
      keyboardType={keyboard}
      placeholder={keyboard === 'decimal-pad' ? '0.00' : undefined}
      testID={key}
    />
  ))
}

function MarginNote() {
  return (
    <Card>
      <Line>
        <Title>Margen y recargo</Title>
        <Icon name="percent" size={18} color={C.brand} />
      </Line>
      <Note>
        El margen bruto se calcula sobre el precio de venta. El recargo se calcula sobre el costo.
      </Note>
      <Note>
        Con un costo de Q8.00 y un precio de Q10.00, ganás Q2.00 por unidad. Eso equivale a un margen
        del 20% y a un recargo del 25%.
      </Note>
    </Card>
  )
}

export default function Product({ state, dispatch, top }) {
  const [screen, setScreen] = useState('home')
  const [selected, setSelected] = useState(null)
  const [draft, setDraft] = useState(makeDraft(null))
  const [formBack, setFormBack] = useState('home')
  const [detailBack, setDetailBack] = useState('home')
  const [review, setReview] = useState(null)
  const [error, setError] = useState('')

  const item = state.items.find((batch) => batch.id === selected)

  function go(screenName) {
    setError('')
    setScreen(screenName)
    top()
  }

  function update(key, value) {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setError('')
  }

  function edit(batch, back) {
    setSelected(batch.id)
    setDraft(makeDraft(batch))
    setFormBack(back)
    go('edit')
  }

  function showDetail(batch, back) {
    setSelected(batch.id)
    setDetailBack(back)
    go('detail')
  }

  function advance() {
    try {
      const values = readDraft(draft)
      const action = { type: 'price', id: item.id, margin: values.margin }
      for (const { key } of fields) {
        if (key !== 'margin' && values[key] !== item[key]) {
          action[key] = values[key]
        }
      }
      const next = apply(state, action).items.find((batch) => batch.id === item.id)
      setReview({ action, batch: next })
      go('review')
    } catch (failure) {
      setError(failure.message)
    }
  }

  function save(action) {
    if (dispatch(action) === true) {
      setError('')
      setScreen('home')
    }
  }

  function create() {
    try {
      const values = readDraft(draft)
      setError('')
      save({ type: 'add', item: { id: nextId(state.items), ...values, price: null, history: [] } })
    } catch (failure) {
      setError(failure.message)
    }
  }

  const errorMessage = error ? (
    <Text accessibilityRole="alert" style={{ color: C.danger, fontSize: 15, fontWeight: '600' }}>
      {error}
    </Text>
  ) : null

  if (screen === 'edit' && item) {
    return (
      <>
        <Card>
          <Title>Calcular precio</Title>
          <DraftFields draft={draft} update={update} />
          {errorMessage}
          <Button label="Revisar precio" testID="advance" onPress={advance} icon="arrow-right" />
          <Button label="Cancelar" onPress={() => go(formBack)} secondary icon="arrow-left" />
        </Card>
        {formBack === 'home' ? (
          <Button
            label="Ver detalle e historial"
            onPress={() => showDetail(item, 'edit')}
            secondary
            icon="clock"
          />
        ) : null}
        <MarginNote />
      </>
    )
  }

  if (screen === 'review' && review) {
    return (
      <>
        <Hero
          label={review.batch.name}
          value={quetzales(review.batch.price)}
          hint="Precio mínimo por unidad apta para la venta"
        />
        <BatchMetrics batch={review.batch} />
        <Card>
          <Button
            label="Confirmar precio"
            testID="confirm"
            onPress={() => save(review.action)}
            icon="check"
          />
          <Button label="Volver a editar" onPress={() => go('edit')} secondary icon="arrow-left" />
        </Card>
      </>
    )
  }

  if (screen === 'detail' && item) {
    return (
      <>
        <Hero
          label={item.name}
          value={item.price === null ? 'Sin precio' : quetzales(item.price)}
          hint={item.price === null ? 'Precio mínimo pendiente' : 'Precio mínimo por unidad'}
        />
        <BatchMetrics batch={item} />
        <Card>
          <Line>
            <Title>Historial de revisiones</Title>
            <Icon name="clock" size={18} color={C.brand} />
          </Line>
          {item.history.length ? (
            item.history
              .slice()
              .reverse()
              .map((revision, index) => (
                <View
                  key={item.history.length - index}
                  style={{ gap: 5, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 9 }}
                >
                  <Metric
                    label={'Revisión ' + (item.history.length - index)}
                    value={quetzales(revision.price)}
                  />
                  <Note>
                    {revision.name +
                      ' · ' +
                      (revision.units - revision.rejects) +
                      ' aptas de ' +
                      revision.units}
                  </Note>
                  <Note>
                    {'Costo ' + quetzales(totalCost(revision)) + ' · Margen ' + revision.margin + '%'}
                  </Note>
                </View>
              ))
          ) : (
            <Note>Todavía no hay revisiones guardadas.</Note>
          )}
        </Card>
        {detailBack === 'home' ? (
          <Button label="Calcular precio" onPress={() => edit(item, 'detail')} icon="edit-2" />
        ) : null}
        <Button label="Volver" onPress={() => go(detailBack)} secondary icon="arrow-left" />
      </>
    )
  }

  if (screen === 'new') {
    return (
      <>
        <Card>
          <Title>Nueva tanda</Title>
          <DraftFields draft={draft} update={update} />
          {errorMessage}
          <Button label="Guardar tanda" testID="create" onPress={create} icon="check" />
          <Button label="Cancelar" onPress={() => go('home')} secondary icon="arrow-left" />
        </Card>
        <MarginNote />
      </>
    )
  }

  const priced = state.items.filter((batch) => batch.price !== null).length
  return (
    <>
      <Hero
        label="Precios confirmados"
        value={priced + ' de ' + state.items.length}
        hint="Tandas con precio mínimo guardado"
      />
      <Card>
        <Line>
          <Title>Tus tandas</Title>
          <Icon name="layers" size={18} color={C.brand} />
        </Line>
        {state.items.map((batch) => (
          <Row
            key={batch.id}
            title={batch.name}
            subtitle={batch.units - batch.rejects + ' de ' + batch.units + ' aptas para vender'}
            right={batch.price === null ? 'Sin precio' : 'Mínimo ' + quetzales(batch.price)}
            onPress={() => (batch.id === 'A1' ? edit(batch, 'home') : showDetail(batch, 'home'))}
            testID={batch.id === 'A1' ? 'open-demo' : undefined}
            icon="package"
          />
        ))}
      </Card>
      <Button
        label="Nueva tanda"
        testID="new"
        onPress={() => {
          setDraft(makeDraft(null))
          go('new')
        }}
        icon="plus"
      />
    </>
  )
}
