import "@/assets/styles/reset.scss"

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'virtual:windi.css'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import DataVVue3 from '@kjgl77/datav-vue3'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
// import * as echarts from 'echarts/core'
// import {
//     TitleComponent,
//     TooltipComponent,
//     GridComponent
//   } from 'echarts/components'
//   import { CanvasRenderer } from 'echarts/renderers'
import router from './router'
import App from './App.vue'


const app = createApp(App)
const pinia = createPinia()

pinia.use(piniaPluginPersistedstate)

app.use(router)
app.use(DataVVue3)
app.use(pinia)
app.use(ElementPlus, { 
    locale: zhCn
})
Object.entries(ElementPlusIconsVue).forEach(([key, component]) => {
    app.component(key, component)
})
// echarts.use([
//     TitleComponent,
//     TooltipComponent,
//     GridComponent,
//     CanvasRenderer
// ])

app.mount('#app')
