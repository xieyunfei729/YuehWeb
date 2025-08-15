
import { defineStore } from 'pinia'
import { ref ,computed } from 'vue'
import { ElMessage } from 'element-plus'
import { JosnGet } from "@/api/josnget";
import useUserStore from '@/stores/useUserStore'

const useUserstore = useUserStore();
export const useKeyboardStore = defineStore('keyboard', () => {

  const sendHIDData = async (inputData) => {
      const receivedData = ref('');
      const hexString = inputData.trim()
      const hexArray = hexString.split(/\s+/)
      const uint8Array = new Uint8Array(32)
      for (let i = 0; i < 32; i++) {
        if (i < hexArray.length) {
          uint8Array[i] = parseInt(hexArray[i], 16)
        } else {
          uint8Array[i] = 0
        }
      }
      await useUserstore.hidDevice.sendReport(0x0, uint8Array)
      useUserstore.hidDevice.addEventListener("inputreport", event => {
        const data = new Uint8Array(event.data.buffer)
        const hexString = Array.from(data)
          .map(byte => byte.toString(16).padStart(2, '0'))
          .join(' ')
        const newLog = `${new Date().toLocaleTimeString()}: ${hexString}\n${receivedData.value}`
        receivedData.value = newLog.slice(0, 500)
      })      
              
      return receivedData.value;
  }









  // 设备连接状态
  const connected = ref(false)
  const currentDevice = ref(null)
  const jsonLoading = ref(false)
  const jsonError = ref(null)
  const receivedJson = ref(null)
  // 声音设置
  const soundEnabled = ref(true)
  const volume = ref(70)
  const soundType = ref('mechanical')
  const keyboardplay = ref('');
  
  // 其他设置
  const responseDelay = ref(50)
  const enableMacro = ref(true)
  const rgbEffects = ref(false)
  const autoConnect = ref(true)

  // 设备状态相关
  const deviceStatus = ref('')
  const device = ref(null)
  const inputData = ref('fe 02')
  const receivedData = ref('')
  const isConnecting = ref(false);

  const lightingSettings = ref({
    mode: 'static',
    zones: [
      { label: '主键区', color: '#FF0000', brightness: 80 },
      { label: '功能键区', color: '#00FF00', brightness: 60 },
      { label: '数字键区', color: '#0000FF', brightness: 70 },
      { label: '边缘灯带', color: '#FFFFFF', brightness: 50 }
    ],
    speed: 5,
    direction: 'right',
    sensitivity: 7,
    customColors: {}
  })

  // 宏定义
  const macros = ref([])
  const isRecording = ref(false)
  const activeMacroId = ref(null)

  // 获取当前活动的宏
  const activeMacro = computed(() => {
    return macros.value.find(m => m.id === activeMacroId.value)
  })


  
    // 发送报告（通用方法）
  const sendReport = async (reportId, data) => {
    if (!connected.value || !currentDevice.value) {
      throw new Error('设备未连接');
    }
    try {
      // 确保数据是 ArrayBuffer
      let buffer;
      if (data instanceof Uint8Array) {
        buffer = data.buffer;
      } else if (data instanceof ArrayBuffer) {
        buffer = data;
      } else {
        const uint8Array = new Uint8Array(data);
        buffer = uint8Array.buffer;
      }
      console.log(`发送报告 ID: ${reportId}, 数据: ${Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join(' ')}`);
      await currentDevice.value.sendReport(reportId, buffer);
      return true;
    } catch (error) {
      console.error(`发送报告 ${reportId} 失败:`, error);
      ElMessage.error(`命令发送失败: ${error.message}`);
      return false;
    }
  };

  

  const disconnectDevice = async () => {
    if (currentDevice.value) {
      try {
        await currentDevice.value.close();
        localStorage.removeItem('lastDevice');
      } catch (error) {
        console.error("断开连接失败:", error);
      }
    }
    connected.value = false;
    currentDevice.value = null;
  }


  
  const resetSettings = () => {
    soundEnabled.value = true
    volume.value = 70
    soundType.value = 'mechanical'
    responseDelay.value = 50
    enableMacro.value = true
    rgbEffects.value = false
    autoConnect.value = true
    currentDevice.value = null
    connected.value = false
    macros.value = []
  }

  // 宏操作方法
  const addMacro = (macro) => {
    macros.value.push({
      id: Date.now().toString(),
      name: `宏 ${macros.value.length + 1}`,
      keyBinding: '',
      delay: 100,
      actions: [],
      ...macro
    })
  }

  const removeMacro = (id) => {
    macros.value = macros.value.filter(m => m.id !== id)
  }

  const startRecording = (macroId) => {
    isRecording.value = true
    activeMacroId.value = macroId
    // 清空现有动作
    const macro = macros.value.find(m => m.id === macroId)
    if (macro) {
      macro.actions = []
    }
  }

  const stopRecording = () => {
    isRecording.value = false
    activeMacroId.value = null
  }

  const updateLightingSettings = (settings) => {
  lightingSettings.value = settings
  rgbEffects.value = true
}

  const resetLightingSettings = () => {
    lightingSettings.value = {
      mode: 'static',
      zones: [
        { label: '主键区', color: '#FF0000', brightness: 80 },
        { label: '功能键区', color: '#00FF00', brightness: 60 },
        { label: '数字键区', color: '#0000FF', brightness: 70 },
        { label: '边缘灯带', color: '#FFFFFF', brightness: 50 }
      ],
      speed: 5,
      direction: 'right',
      sensitivity: 7,
      customColors: {}
    }
  }

  const recordAction = (action) => {
    if (isRecording.value && activeMacroId.value) {
      const macro = macros.value.find(m => m.id === activeMacroId.value)
      if (macro) {
        macro.actions.push({
          code: action.code,
          key: action.key,
          ctrlKey: action.ctrlKey,
          shiftKey: action.shiftKey,
          altKey: action.altKey,
          metaKey: action.metaKey,
          timestamp: Date.now()
        })
      }
    }
  }

  const bindKeyToMacro = (macroId, key) => {
    const macro = macros.value.find(m => m.id === macroId)
    if (macro) {
      macro.keyBinding = key.code
    }
  }

  const clearMacroActions = (macroId) => {
    const macro = macros.value.find(m => m.id === macroId)
    if (macro) {
      macro.actions = []
    }
  }

  const removeMacroAction = (macroId, actionIndex) => {
    const macro = macros.value.find(m => m.id === macroId)
    if (macro) {
      macro.actions.splice(actionIndex, 1)
    }
  }

  const executeMacro = (macroId) => {
    const macro = macros.value.find(m => m.id === macroId)
    if (macro && macro.actions.length > 0) {
      console.log('Executing macro:', macro.name)
      // 实际执行宏的逻辑
      macro.actions.forEach((action, index) => {
        setTimeout(() => {
          console.log('Executing action:', action)
          // 这里应该触发实际的键盘事件
        }, index * macro.delay)
      })
    }
  }

  const loadMacros = () => {
    const saved = localStorage.getItem('keyboardMacros')
    if (saved) {
      try {
        macros.value = JSON.parse(saved)
      } catch (e) {
        console.error('Failed to load macros', e)
      }
    }
  }

  const saveMacros = () => {
    localStorage.setItem('keyboardMacros', JSON.stringify(macros.value))
  }

const fetchConfig = async () => {
  deviceStatus.value = "正在获取配置..."
  try {
    const sizeCmd = new Uint8Array([0xFE, 0x01])
    await device.value.sendReport(0x0, sizeCmd)
    const sizeData = await waitForDeviceResponse(1000)
    if (!sizeData || sizeData.length < 4) {
      throw new Error("获取大小失败：无效的响应")
    }
    const sz = new DataView(sizeData.buffer).getUint32(0, true)
    let payload = new Uint8Array(0)
    let block = 0
    let remaining = sz
    while (remaining > 0) {
      const blockCmd = new Uint8Array([0xFE, 0x02, block & 0xFF])
      await device.value.sendReport(0x0, blockCmd)
      const packet = await waitForDeviceResponse(1000)
      if (!packet) {
        throw new Error(`获取数据块 ${block} 失败：超时`)
      }
      const chunk = packet.slice(0, Math.min(remaining, 32))
      payload = new Uint8Array([...payload, ...chunk])
      remaining -= chunk.length
      block++
      deviceStatus.value = `接收中... (${sz - remaining}/${sz} 字节)`
    }
    if (payload.length > 0) {
      try {
        const properties = new Uint8Array(5);
        properties.set(payload.subarray(0, 5));
        const lc = (properties[0] >> 4) & 0x0F;
        const lp = (properties[0] >> 2) & 0x03;
        const pb = properties[0] & 0x03;
        if (lc > 8 || lp > 4 || pb > 4) {
          console.warn("检测到非标准属性，尝试使用默认值修正");
          properties[0] = 0x03;
        }
        const payloadArray = Array.from(payload)
        const result = await JosnGet(payloadArray);
        keyboardplay.value = result.data;
        console.log(keyboardplay.value);
        
      } catch (e) {
        connected.value = false;
        ElMessage.warning("配置获取成功但解析失败")
      }
    }
  } catch (error) {
    connected.value = false;
    // ElMessage.error(`获取配置失败: ${error.message}`)
    deviceStatus.value = `获取配置失败: ${error.message}`
  }
}

const waitForDeviceResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("设备响应超时"))
    }, timeout)

    const handler = (event) => {
      clearTimeout(timer)
      device.value.removeEventListener("inputreport", handler)
      resolve(new Uint8Array(event.data.buffer))
    }

    device.value.addEventListener("inputreport", handler)
  })
}

const logReceivedData = (data) => {
  const hexString = Array.from(data)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join(' ')
  const newLog = `${new Date().toLocaleTimeString()}: ${hexString}\n${receivedData.value}`
  receivedData.value = newLog.slice(0, 500)
}

  // onMounted( async() => {
  //   await connectHIDDevice();
  //   await sendHIDData();
  //   await fetchConfig();
  // });

  return {
    // 状态
    connected,
    currentDevice,
    soundEnabled,
    volume,
    soundType,
    responseDelay,
    enableMacro,
    rgbEffects,
    autoConnect,
    macros,
    isRecording,
    activeMacro,
    receivedJson,
    jsonLoading,
    isConnecting,
    jsonError,
    // 方法

    sendHIDData,
    fetchConfig,
    disconnectDevice,
    resetSettings,
    addMacro,
    sendReport,
    removeMacro,
    startRecording,
    stopRecording,
    recordAction,
    bindKeyToMacro,
    clearMacroActions,
    removeMacroAction,
    executeMacro,
    loadMacros,
    saveMacros,
    rgbEffects,
    lightingSettings,
    updateLightingSettings,
    resetLightingSettings
  }
})