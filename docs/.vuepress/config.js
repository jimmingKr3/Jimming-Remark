import { defineUserConfig } from 'vuepress'
import { viteBundler } from '@vuepress/bundler-vite'
import { defaultTheme } from '@vuepress/theme-default'
import UnoCSS from 'unocss/vite'

export default defineUserConfig({
  lang: 'zh-CN',
  title: 'Jimming 的笔记本',
  description: '前端 / 工程实践 / 随手记',

  bundler: viteBundler({
    viteOptions: {
      plugins: [UnoCSS({ configFile: 'uno.config.js' })],
    },
  }),

  theme: defaultTheme({
    logo: false,
    navbar: [
      { text: '首页', link: '/' },
      { text: '笔记', link: '/notes/' },
    ],

    sidebar: {
      '/notes/': [
        {
          text: 'CSS 效果',
          collapsible: true,
          items: [
            '/notes/css-glitch.md',
          ],
        },
      ],
    },

    editLink: false,
    contributors: false,
    lastUpdated: true,
  }),

  head: [
    ['meta', { name: 'theme-color', content: '#0b0d14' }],
    ['link', { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
  ],
})
