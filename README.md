<h1 align="center">⚽ Mapa de Pases</h1>

<p align="center">
  Registrá pases y tiros de un partido de fútbol en una pizarra táctica y obtené estadísticas al instante.<br>
  <a href="https://mapa-de-pases.vercel.app"><strong>mapa-de-pases.vercel.app »</strong></a>
</p>

<p align="center">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-vanilla-f7df1e?logo=javascript&logoColor=black">
  <img alt="SVG" src="https://img.shields.io/badge/SVG-FFB13B?logo=svg&logoColor=black">
  <img alt="Sin dependencias" src="https://img.shields.io/badge/dependencias-0-22c55e">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=white">
</p>

---

## Qué es

Una herramienta para analistas, entrenadores o cualquiera que quiera seguir un partido con datos. Mientras mirás el partido, vas tocando jugadores en la cancha para registrar cada pase y cada remate. La app arma el mapa de pases, las conexiones entre jugadores, el mapa de calor y las estadísticas de cada equipo.

Está hecha con **JavaScript puro, HTML y CSS**, sin frameworks, sin build y sin dependencias. La cancha es un SVG a escala real (105 × 68 m).

## Funcionalidades

- **Configuración del partido en 3 pasos**: nombre y color de cada equipo, formación y el plantel (número, nombre y posición).
- **8 formaciones**: 4-4-2, 4-3-3, 4-2-3-1, 3-5-2, 5-3-2, 3-4-3, 4-5-1 y 4-1-4-1. Los jugadores también se pueden arrastrar para ajustar la posición.
- **Registro de pases**: tocás al que pasa, después al que recibe, y marcás el pase como ✓ completado o ✗ interceptado.
- **Registro de tiros**: tocás al jugador, marcás en la cancha desde dónde remató y elegís si fue gol, atajado o afuera.
- **Vistas**: partido completo, solo el local, solo el visitante o táctica, filtrando por línea (arquero, defensa, medio, delantera).
- **Pantalla dividida**: sumá paneles con el mapa de calor de pases y el mapa de tiros de cada equipo.
- **Estadísticas** por equipo y por jugador (pases, precisión, destinatarios frecuentes), las conexiones más repetidas y los últimos pases.
- **Filtros** por equipo y por tipo de pase.
- **Deshacer** el último registro.
- **Exportar** a JSON, CSV (listo para Excel) o PNG de la cancha.
- **Guardado automático** en el navegador: si cerrás la pestaña, el partido sigue ahí.

## Atajos de teclado

| Tecla | Acción |
|---|---|
| `P` | Activar o desactivar el modo pase |
| `T` | Activar o desactivar el modo tiro |
| `Esc` | Cancelar el registro en curso |
| `Ctrl` + `Z` | Deshacer el último pase o tiro |

## Cómo usarla

1. Abrí la app y completá los 3 pasos de configuración.
2. Tocá **Pase** (o `P`) y registrá cada pase tocando a los dos jugadores.
3. Tocá **Tiro** (o `T`) para registrar remates.
4. Mirá las estadísticas en el panel lateral y sumá paneles para ver los mapas de calor y de tiros.
5. Al terminar, exportá los datos.

## Correrla localmente

No hace falta instalar nada. Cloná el repo y abrí `index.html` en el navegador:

```bash
git clone https://github.com/Bautistahermosid/MapaDePases.git
cd MapaDePases
xdg-open index.html   # en macOS: open index.html
```

Si preferís un servidor local:

```bash
npx serve .
```

## Estructura

```
index.html          # Maquetado: configuración, cancha, paneles y modales
css/main.css        # Estilos (tema oscuro, pizarra táctica)
js/
├── state.js        # Estado global y guardado en localStorage
├── formations.js   # Medidas de la cancha y formaciones
├── field.js        # Dibujo de la cancha en SVG
├── setup.js        # Asistente de configuración en 3 pasos
├── players.js      # Jugadores: dibujo, arrastre y tooltips
├── passes.js       # Registro de pases
├── shots.js        # Registro de tiros y mapa de tiros
├── stats.js        # Cálculo y render de estadísticas
├── views.js        # Modos de vista y filtro táctico
├── export.js       # Exportación a JSON, CSV y PNG
└── app.js          # Punto de entrada: eventos, atajos, deshacer y paneles
```

Los scripts se cargan en orden desde `index.html` y comparten el estado a través de `AppState`.

## Ideas a futuro

- Registrar el minuto del partido en cada evento.
- Más eventos: recuperaciones, faltas, centros.
- Importar un partido desde un JSON exportado.
