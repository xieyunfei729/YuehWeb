import { defineStore } from 'pinia'

const getInitialState = () => ({
  hidDevice: "",
  maxtier: "",
  name: "",
  isConnecting: true,
  keymapData: "",
  axisInfo: {},
  keyboard: ""
});

const useUserStore = defineStore('User',{
  state: () => ({
    hidDevice: "",
    init: true,
    maxtier: "",
    keymapData: "",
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
      this.keymapData = data;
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
      if (!this.keymapData || !this.keyboard) return null;
      
      const rows = this.keyboard.matrix.rows;
      const cols = this.keyboard.matrix.cols;
      const keyIndex = row * cols + col;
      const valueOffset = (layer * rows * cols * 2) + (keyIndex * 2);
      
      if (valueOffset + 1 >= this.keymapData.length) return null;
      
      const lowByte = this.keymapData[valueOffset];
      const highByte = this.keymapData[valueOffset + 1];
      return (lowByte << 8) | highByte;
    }
  },
  // persist: true,
})

export default useUserStore;