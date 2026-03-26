import { defineStore } from 'pinia'

const getInitialState = () => ({
  hidDevice: "",
  maxtier: "",
  name: "",
  isConnecting: true,
  k_layoutData: "",
  axisInfo: {},
  keyboard: ""
});

const useUserStore = defineStore('User',{
  state: () => ({
    hidDevice: "",
    init: true,
    maxtier: "",
    k_layoutData: "",
    windows: "",
    name: "",
    adParams: {},
    axisInfo: {},
    isConnecting: true,
    keyboard: "",
    showFirmwareDialog: false,
    Project: '',
  }),
  actions:{
    reset() {
      // 获取初始状态对象
      const initialState = getInitialState();
      this.$patch(initialState);
      // this.$reset();// 强制刷新UI
    },
    setKeymapData(data) {
      this.k_layoutData = data;
    },
       updateAxisForKey(row, col, axis) {
      this.axisInfo[`${row}-${col}`] = axis;
    },
    
    getAxisForKey(row, col) {
      return this.axisInfo[`${row}-${col}`];
    },

        // 更新轴体信息
    updateAxisForKeys(axisInfo) {
      // 这里根据您之前的逻辑更新轴体信息
    },

     updateAdParam(keyCode, params) {
      this.adParams[keyCode] = params;
    },
    
    // 获取键的AD参数
    getKeyAdParams(row, col) {
      return this.adParams[`key-${row}-${col}`];
    },
    
    // 获取指定键位的值
    getKeyValue(layer, row, col) {
      if (!this.k_layoutData || !this.keyboard) return null;
      
      const rows = this.keyboard.k_rc.rows;
      const cols = this.keyboard.k_rc.cols;
      const keyIndex = row * cols + col;
      const valueOffset = (layer * rows * cols * 2) + (keyIndex * 2);
      
      if (valueOffset + 1 >= this.k_layoutData.length) return null;
      
      const lowByte = this.k_layoutData[valueOffset];
      const highByte = this.k_layoutData[valueOffset + 1];
      return (lowByte << 8) | highByte;
    }
  },
  // persist: true,
})

export default useUserStore;