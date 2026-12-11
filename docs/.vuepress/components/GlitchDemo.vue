<template>
  <div class="glitch-demo">
    <div ref="host" class="gd-stage rounded-md"></div>

    <div class="gd-editor mt-2">
      <div class="gd-tabs select-none">
        <button
          v-for="t in tabs"
          :key="t"
          type="button"
          class="gd-tab"
          :class="{ 'is-active': tab === t }"
          @click="switchTab(t)"
        >
          {{ t }}
        </button>
        <span v-if="jsError" class="gd-error">{{ jsError }}</span>
      </div>

      <div ref="editorHost" class="gd-cm"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount, shallowRef } from 'vue'

const tabs = ['HTML', 'JS', 'CSS']
const tab = ref('CSS')
const jsError = ref('')

const DEFAULT_HTML = '<div class="title">CINEMA</div>'

const DEFAULT_JS = `// $ / $$ 指向预览区内部（Shadow DOM，
// document.querySelector 在这里取不到元素）

const t = $('.title')

t.addEventListener('click', () => {
  t.textContent = t.textContent === 'CINEMA' ? 'GLITCH' : 'CINEMA'
})
`

const DEFAULT_CSS = `/* 改数字试试：位移、偏移、颜色、时长 */

.title {
  font-family: "Montserrat", "Segoe UI", system-ui, sans-serif;
  font-size: 52px;
  font-weight: 700;
  letter-spacing: .02em;
  color: #fff;
  white-space: nowrap;
  cursor: pointer;
  animation: rgb-glitch 5s ease infinite;
}

@keyframes rgb-glitch {
  0%, 92%, 100% {
    transform: translate(0);
    text-shadow: none;
    opacity: 1;
  }
  93% {
    transform: translate(-4px, 2px);
    text-shadow:
      rgba(255, 0, 0, .8) -6px 0 0,
      rgba(0, 255, 255, .8) 6px 0 0;
    opacity: .9;
  }
  94% {
    transform: translate(6px, -2px);
    text-shadow:
      rgba(255, 0, 0, .9) 4px 0 0,
      rgba(0, 255, 255, .9) -4px 0 0;
    opacity: 1;
  }
  95% {
    transform: translate(-2px, 4px) skewX(-2deg);
    text-shadow:
      rgba(255, 0, 0, .7) -8px 0 0,
      rgba(0, 255, 255, .7) 8px 0 0,
      rgba(0, 255, 0, .5) 0 -4px 0;
    opacity: .85;
  }
  96% {
    transform: translate(4px, -4px) skewX(3deg);
    text-shadow:
      rgba(255, 0, 0, .9) 10px 0 0,
      rgba(0, 255, 255, .9) -10px 0 0;
    opacity: 1;
  }
  97% {
    transform: translate(2px);
    text-shadow:
      rgba(255, 0, 0, .6) -4px 0 0,
      rgba(0, 255, 255, .6) 4px 0 0;
    opacity: .95;
  }
}`

const BASE_CSS = `
:host {
  display: block;
  height: 100%;
}
.wrap {
  height: 100%;
  display: grid;
  place-items: center;
}
.wrap > * {
  max-width: 100%;
}
`

const html = ref(DEFAULT_HTML)
const js = ref(DEFAULT_JS)
const css = ref(DEFAULT_CSS)

const host = ref(null)
const editorHost = ref(null)
const view = shallowRef(null)

const sources = { HTML: html, JS: js, CSS: css }

let styleEl = null
let slotEl = null
let lastHtml = null
let lastJs = null
let currentDoc = 'CSS'
let createState = null

onMounted(async () => {
  const shadow = host.value.attachShadow({ mode: 'open' })
  styleEl = document.createElement('style')
  slotEl = document.createElement('div')
  slotEl.className = 'wrap'
  shadow.append(styleEl, slotEl)
  sync()

  const [core, viewMod, stateMod, langMod, cmdMod, htmlLang, jsLang, cssLang, darkMod] =
    await Promise.all([
      import('codemirror'),
      import('@codemirror/view'),
      import('@codemirror/state'),
      import('@codemirror/language'),
      import('@codemirror/commands'),
      import('@codemirror/lang-html'),
      import('@codemirror/lang-javascript'),
      import('@codemirror/lang-css'),
      import('@codemirror/theme-one-dark'),
    ])

  const { EditorView, keymap } = viewMod
  const { EditorState } = stateMod
  const { syntaxHighlighting } = langMod
  const { indentWithTab } = cmdMod
  const { basicSetup } = core
  const { oneDarkHighlightStyle } = darkMod

  const langOf = {
    HTML: htmlLang.html(),
    JS: jsLang.javascript(),
    CSS: cssLang.css(),
  }

  const cmTheme = EditorView.theme(
    {
      '&': {
        height: '100%',
        backgroundColor: '#0b0d14',
        color: '#e8e8e8',
        fontSize: '12.5px',
      },
      '.cm-scroller': {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Courier New", monospace',
        lineHeight: '1.65',
      },
      '.cm-scroller::-webkit-scrollbar': {
        width: '12px',
        height: '12px',
      },
      '.cm-scroller::-webkit-scrollbar-track': {
        background: 'transparent',
      },
      '.cm-scroller::-webkit-scrollbar-thumb': {
        backgroundColor: 'rgba(255,255,255,.18)',
        borderRadius: '6px',
        border: '2px solid transparent',
        backgroundClip: 'content-box',
      },
      '.cm-scroller::-webkit-scrollbar-thumb:hover': {
        backgroundColor: 'rgba(255,255,255,.32)',
        backgroundClip: 'content-box',
      },
      '.cm-scroller::-webkit-scrollbar-thumb:active': {
        backgroundColor: 'rgba(255,255,255,.45)',
        backgroundClip: 'content-box',
      },
      '.cm-scroller::-webkit-scrollbar-corner': {
        background: 'transparent',
      },
      '.cm-content': { padding: '10px 0' },
      '.cm-gutters': {
        backgroundColor: '#0b0d14',
        color: 'rgba(255,255,255,.22)',
        border: 'none',
        borderRight: '1px solid rgba(255,255,255,.06)',
      },
      '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,.035)' },
      '.cm-activeLineGutter': { backgroundColor: 'rgba(255,255,255,.035)' },
      '.cm-cursor': { borderLeftColor: '#7ab0ff' },
      '&.cm-focused': { outline: 'none' },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
        backgroundColor: 'rgba(120,180,255,.25)',
      },
    },
    { dark: true },
  )

  createState = (name) =>
    EditorState.create({
      doc: sources[name].value,
      extensions: [
        basicSetup,
        keymap.of([indentWithTab]),
        langOf[name],
        cmTheme,
        syntaxHighlighting(oneDarkHighlightStyle),
        EditorView.updateListener.of((u) => {
          if (!u.docChanged) return
          sources[currentDoc].value = u.state.doc.toString()
        }),
      ],
    })

  currentDoc = tab.value
  view.value = new EditorView({
    state: createState(currentDoc),
    parent: editorHost.value,
  })
})

onBeforeUnmount(() => {
  if (view.value) view.value.destroy()
})

function switchTab(name) {
  if (name === tab.value) return
  if (view.value && createState) {
    sources[currentDoc].value = view.value.state.doc.toString()
    currentDoc = name
    view.value.setState(createState(name))
  } else {
    currentDoc = name
  }
  tab.value = name
}

function sync() {
  if (!styleEl || !slotEl) return

  styleEl.textContent = BASE_CSS + '\n' + css.value

  if (html.value !== lastHtml || js.value !== lastJs) {
    slotEl.innerHTML = html.value
    lastHtml = html.value
    lastJs = js.value
    runJs()
  }
}

function runJs() {
  const code = js.value.trim()
  jsError.value = ''
  if (!code) return

  try {
    const fn = new Function('root', `
      const $ = (s) => root.querySelector(s)
      const $$ = (s) => Array.from(root.querySelectorAll(s))
      ${code}
    `)
    fn(slotEl)
  } catch (err) {
    jsError.value = err && err.message ? err.message : String(err)
  }
}

watch([html, js, css], sync)

function replay() {
  const el = slotEl && slotEl.querySelector('.title')
  if (!el) return
  el.style.animation = 'none'
  void el.offsetWidth
  el.style.animation = ''
}

function reset() {
  html.value = DEFAULT_HTML
  js.value = DEFAULT_JS
  css.value = DEFAULT_CSS

  tab.value = 'CSS'
  currentDoc = 'CSS'
  if (view.value && createState) view.value.setState(createState('CSS'))
}
</script>

<style scoped>
.glitch-demo {
  margin: 24px 0;
  overflow: hidden;
}

.gd-stage {
  height: 300px;
  overflow: hidden;
  background:
    radial-gradient(ellipse 70% 55% at 50% 42%, rgba(72, 112, 200, .18), transparent 70%),
    #0b0d14;
}

.gd-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-top: 1px solid rgba(255, 255, 255, .08);
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 12.5px;
}

.gd-hint {
  flex: 1 1 auto;
  min-width: 0;
  color: rgba(255, 255, 255, .4);
}

.gd-bar button {
  font: inherit;
  color: rgba(255, 255, 255, .88);
  background: rgba(255, 255, 255, .08);
  border: 1px solid rgba(255, 255, 255, .14);
  border-radius: 999px;
  padding: 5px 14px;
  cursor: pointer;
  white-space: nowrap;
  transition: background .15s ease, transform .08s ease;
}

.gd-bar button:hover {
  background: rgba(255, 255, 255, .17);
}

.gd-bar button:active {
  transform: scale(.94);
}

.gd-bar button.gd-ghost {
  background: transparent;
  color: rgba(255, 255, 255, .55);
}

.gd-editor {
  border-top: 1px solid rgba(255, 255, 255, .08);
  background: #0b0d14;
}

.gd-tabs {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 0 14px;
  background: #0e1016;
}

.gd-tab {
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 11px;
  letter-spacing: .12em;
  color: rgba(255, 255, 255, .35);
  background: none;
  border: 0;
  border-bottom: 2px solid transparent;
  padding: 11px 12px 9px;
  cursor: pointer;
  transition: color .15s ease, border-color .15s ease;
}

.gd-tab:hover {
  color: rgba(255, 255, 255, .72);
}

.gd-tab.is-active {
  color: #fff;
  border-bottom-color: rgba(120, 180, 255, .85);
}

.gd-error {
  margin-left: auto;
  padding-left: 12px;
  color: #ff8a8a;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gd-cm {
  height: 300px;
  overflow: hidden;
}

@media (max-width: 600px) {
  .gd-stage,
  .gd-cm { height: 200px; }
  .gd-hint { flex: 1 0 100%; }
  .gd-error { display: none; }
}
</style>
