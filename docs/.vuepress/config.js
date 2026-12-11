import { defineUserConfig } from 'vuepress'
import { viteBundler } from '@vuepress/bundler-vite'
import { defaultTheme } from '@vuepress/theme-default'
import UnoCSS from 'unocss/vite'

export default defineUserConfig({
  lang: 'zh-CN',
  title: 'Jimming 的笔记本',
  description: '前端 / 工程实践 / 随手记',

  // GitHub Pages 是 https://jimmingkr3.github.io/Jimming-Remark/
  // 本地 dev 仍用根路径，只有生产构建才加子目录前缀
  base: process.env.NODE_ENV === 'production' ? '/Jimming-Remark/' : '/',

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
