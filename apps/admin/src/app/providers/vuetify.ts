import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { ru } from 'vuetify/locale'

export const vuetify = createVuetify({
  components,
  directives,
  locale: {
    locale: 'ru',
    messages: { ru },
  },
  theme: {
    defaultTheme: 'adminLight',
    themes: {
      adminLight: {
        dark: false,
        colors: {
          background: '#f0f0f1',
          surface: '#ffffff',
          primary: '#2271b1',
          secondary: '#646970',
          success: '#00a32a',
          error: '#d63638',
          'on-background': '#1d2327',
          'on-surface': '#1d2327',
        },
      },
    },
  },
})
