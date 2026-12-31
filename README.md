# Tanda Justa

Calcular el precio mínimo por lote artesanal incluyendo horas, empaque y piezas defectuosas. Aplicación de práctica en español de Guatemala con React Native y Expo para Android, iOS y web.

<p><img src="docs/inicio.png" width="245" alt="Inicio de Tanda Justa"/> &nbsp; <img src="docs/resultado.png" width="245" alt="Resultado guardado de la operación"/></p>

## Probá el recorrido

Cotizá doce velas con dos descartes, Q120 de costo y 20 % de margen. El precio mínimo por las diez vendibles es Q15 cada una. Probá otro margen.

El resultado de la demostración incluye **Mínimo Q15.00**. Podés agregar otro registro, modificar los valores del formulario y revisar el cálculo antes de confirmar. La flecha de la barra superior deshace la última operación, incluso tras recargar. El menú de tres puntos permite restaurar los datos de ejemplo, previa confirmación.

Calcula el costo de materiales, mano de obra y empaque por pieza vendible. Para un margen de 20 % divide entre 0,80 y redondea hacia arriba al centavo. Sin impuestos ni transacciones.

## Desarrollo

Usá Node 24, npm y un emulador o simulador con Expo Go compatible con SDK 54.

```sh
npm ci
npm test
npm start
```

- Elegí `a` para Android o `i` para el simulador de iOS en macOS. Usá `npm run web` para probar en el navegador.
- `npx expo export --platform all` genera los paquetes de Expo. Para publicar en tiendas se necesitan builds nativos, configuración y firma.
- `domain.js` implementa las reglas puras. `Product.js` contiene las pantallas. `App.js` gestiona el almacenamiento, errores y restauración. `ui.js` e `identity.json` definen los componentes y la apariencia.
- Las pruebas en `tests/` incluyen la suite del producto y tres controles de aceptación. Para automatizar la demostración pulsá `open-demo`, `advance` y `confirm` en ese orden.

## Datos y límites

Usá solo datos ficticios. La persistencia local de AsyncStorage no está cifrada. No se envían datos por red desde el flujo del producto. No hay autenticación, pagos, sincronización entre equipos ni copias de seguridad. Antes de usar información real revisá privacidad, permisos, retención y recuperación de datos.

## Autoría

GPT-6.2 Sol mediante un subagente de Codex generó los primeros borradores de las reglas, la interfaz y la suite de dominio. Codex preparó la base compartida de Expo, la integración, los controles de aceptación, la revisión y el formato final. Se conservó el cálculo por lote de Sol en centavos y la revisión antes de guardar. La coordinación añadió controles externos y la integración del proyecto.

[Registro de generación](generation.json) con las huellas SHA-256 de los archivos iniciales e integrados. Las capturas de esta guía corresponden a la versión web móvil y usan datos de ejemplo.
