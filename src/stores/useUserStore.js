import { defineStore } from 'pinia'
import { ref } from 'vue';

const getInitialState = () => ({
  
  name: "",
  isConnecting: true,
  keyboard: ""
});

const useUserStore = defineStore('User',{
  state: () => ({
    init: true,
    name: "",
    isConnecting: true,
    keyboard: ""
  }),
  actions:{
    reset() {
      // 获取初始状态对象
      const initialState = getInitialState();
      this.$patch(initialState);
      // this.$reset();// 强制刷新UI
    },
  },
  // persist: true,
})

export default useUserStore;