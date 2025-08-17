import { createWebHashHistory, createRouter } from 'vue-router'

const routes = [
    {
        path: "/",
        redirect: "/home", // 修改这里改变默认路由
    },
    {
        path: "/",
        component: () => import("@/view/index.vue"),
        children: [
          {
            path: "home",
            component: () => import("@/view/Home/index.vue"),
          },
          {
            path: "lamp",
            component: () => import("@/view/Lamp/index.vue"),
          },
          {
            path: "magnetism",
            component: () => import("@/view/Magnetism/index.vue"),
          },
          {
            path: "Macro",
            component: () => import("@/view/Macro/index.vue"),
          },
          {
            path: "seting",
            component: () => import("@/view/Seting/index.vue"),
          },
          {
            path: "Text",
            component: () => import("@/view/Text/index.vue"),
          },
        ]
    },
    {
        path: '/:pathMatch(.*)',
        name: 'NotFound',
        component: () => import("@/pages/Error/404.vue"),
    }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router