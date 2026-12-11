import 'virtual:uno.css'
import { defineClientConfig } from 'vuepress/client'
import GlitchDemo from './components/GlitchDemo.vue'

export default defineClientConfig({
  enhance({ app }) {
    app.component('GlitchDemo', GlitchDemo)
  },
})
