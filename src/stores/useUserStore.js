import { defineStore } from 'pinia'

const useUserStore = defineStore('User',{
  state: () => ({
    name: "",
    isConnecting: false,
    keyboard: ""

  }),
  actions:{
    
  },
  persist: true,
})

export default useUserStore;