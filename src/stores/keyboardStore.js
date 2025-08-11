import { defineStore } from 'pinia'
import { ref ,computed,onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { KeyboardCommands ,CommandGenerator } from '@/utils/keyboardCommands.js'
// import LZMA from 'lzma-purejs';

export const useKeyboardStore = defineStore('keyboard', () => {
  // 设备连接状态
  const connected = ref(false)
  const isRefreshing = ref(false)
  const currentDevice = ref(null)
   const receivedReports = ref([])
  const deviceJson = ref(null)
  const jsonLoading = ref(false)
  const jsonError = ref(null)
  const receivedJson = ref(null)
  const pendingJsonRequest = ref(null)
  // 声音设置
  const soundEnabled = ref(true)
  const volume = ref(70)
  const soundType = ref('mechanical')
  
  // 其他设置
  const responseDelay = ref(50)
  const enableMacro = ref(true)
  const rgbEffects = ref(false)
  const autoConnect = ref(true)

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

// 设备连接事件处理
const setupHIDListeners = () => {
  navigator.hid.addEventListener('disconnect', ({ device }) => {
    if (device === currentDevice.value) {
      disconnectDevice();
      ElMessage.warning('设备已断开连接');
    }
  })
}

const fetchDeviceJson = async () => {
  if (!connected.value || !currentDevice.value) {
    throw new Error('设备未连接');
  }
  
  jsonLoading.value = true;
  jsonError.value = null;
  
  try {
    // 1. 获取键盘ID
    console.log("发送 GET_KEYBOARD_ID 命令");
    await sendReport(0, KeyboardCommands.VIAL_GET_KEYBOARD_ID);
    
    // 等待键盘ID响应
    const idResponse = await waitForReport(0, (data) => {
      return data[0] === 0xFE && data[1] === 0x00;
    }, 5000);
    
    // 解析键盘ID和协议版本
    const protocol = new DataView(idResponse.buffer).getUint8(2);
    const keyboardId = new DataView(idResponse.buffer).getBigUint64(3, true);
    console.log(`键盘协议版本: ${protocol}, 键盘ID: ${keyboardId.toString(16)}`);
    
    // 2. 获取JSON大小
    console.log("发送 GET_SIZE 命令");
    await sendReport(0, KeyboardCommands.VIAL_GET_SIZE);
    
    // 等待大小响应
    const sizeResponse = await waitForReport(0, (data) => {
      return data[0] === 0x4C; // 根据您的日志，设备使用0x4C表示大小响应
    }, 5000);
    
    // 解析JSON数据大小（小端格式）
    const size = new DataView(sizeResponse.buffer).getUint32(0, true);
    console.log('JSON 数据大小:', size, '字节');
    
    // 3. 分块获取数据
    let payload = new Uint8Array();
    let block = 0;
    let remaining = size;
    const MSG_LEN = 32; // 每个消息块长度
    
    while (remaining > 0) {
      // 发送 GET_DEFINITION 命令
      const getDefinitionCmd = CommandGenerator.vialCommand(
        commandDefinitions.VIAL_GET_DEFINITION, 
        block
      );
      
      console.log(`发送 GET_DEFINITION 命令 (块 ${block})`);
      await sendReport(0, getDefinitionCmd);
      
      // 等待块响应
      const blockResponse = await waitForReport(0, (data) => {
        return data[0] === 0xFE && data[1] === 0x02;
      }, 5000);
      
      // 计算本次获取的数据长度
      const chunkSize = Math.min(remaining, MSG_LEN);
      
      // 提取有效数据（跳过命令前缀和块索引）
      const chunkData = blockResponse.subarray(6, 6 + chunkSize);
      payload = new Uint8Array([...payload, ...chunkData]);
      
      console.log(`收到块 ${block} (${chunkData.length} 字节) 总大小: ${payload.length}/${size}`);
      
      block++;
      remaining -= chunkSize;
    }
    
    // 4. 尝试解析JSON
    try {
      // 如果有压缩，先解压缩（此处假设为LZMA）
      // const decompressed = lzma.decompress(payload);
      // const jsonString = new TextDecoder().decode(decompressed);
      
      // 根据您的日志，数据可能没有压缩
      const jsonString = new TextDecoder().decode(payload);
      console.log("原始 JSON 字符串:", jsonString);
      
      const parsedJson = JSON.parse(jsonString);
      
      deviceJson.value = parsedJson;
      console.log('成功解析键盘定义 JSON:', parsedJson);
      return parsedJson;
    } catch (e) {
      throw new Error('JSON 解析失败: ' + e.message);
    }
  } catch (error) {
    jsonError.value = error;
    throw error;
  } finally {
    jsonLoading.value = false;
  }
};

const waitForReport = (reportId, matcher, timeout = 5000) => {
  return new Promise((resolve, reject) => {
    let resolved = false;
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject(new Error(`等待报告超时 (报告ID: ${reportId})`));
      }
    }, timeout);
    
    const handler = (event) => {
      if (resolved) return;
      if (event.reportId !== reportId) return;
      
      const data = new Uint8Array(event.data.buffer);
      const hexString = Array.from(data).map(b => b.toString(16).padStart(2, '0')).join(' ');
      console.log(`收到报告 (ID: ${reportId}): ${hexString}`);
      
      if (matcher(data)) {
        resolved = true;
        clearTimeout(timer);
        currentDevice.value.removeEventListener('inputreport', handler);
        resolve(data);
      }
    };
    
    currentDevice.value.addEventListener('inputreport', handler);
  });
};


  const handleJsonResponse = (data) => {
  try {
    // 尝试解析JSON - 根据实际协议调整
    const jsonString = new TextDecoder().decode(data)
    const jsonData = JSON.parse(jsonString)
    receivedJson.value = jsonData
    console.log('成功解析JSON:', jsonData)
    return jsonData
  } catch (e) {
    throw new Error('JSON解析失败')
  }
}

  // 设备操作方法
const connectDevice = async () => {
  try {
    const devices = await navigator.hid.requestDevice({
      filters: [{ usagePage: 65376, usage: 97 }]
    });
    
    if (!devices || devices.length === 0) {
      throw new Error('未选择设备');
    }
    const device = devices[0];
    await device.open();

    device.addEventListener('inputreport', handleInputReport);
    currentDevice.value = device;
    connected.value = true;
    receivedReports.value = [];
    await device.sendReport(0, KeyboardCommands.INIT);
    console.log('发送了INIT命令，准备接收JSON');

    return device;
  } catch (error) {
    console.error("连接失败:", error);
    ElMessage.error(`连接失败: ${error.message}`);
    connected.value = false;
    return null;
  }
}
  
    // 发送报告（通用方法）
const sendReport = async (reportId, data) => {
  if (!connected.value || !currentDevice.value) {
    throw new Error('设备未连接');
  }
  try {
    // 确保数据是 ArrayBuffer 类型
    let buffer;
    if (data instanceof Uint8Array) {
      buffer = data.buffer;
    } else if (data instanceof ArrayBuffer) {
      buffer = data;
    } else {
      throw new Error('无效的数据类型，必须是 Uint8Array 或 ArrayBuffer');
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

  //处理输入报告
const handleInputReport = (event) => {
  const { reportId, data } = event;
  const reportData = new Uint8Array(data.buffer);
  
  // 记录所有接收到的报告
  receivedReports.value.push({
    timestamp: new Date(),
    reportId,
    data: reportData
  });
  
  console.log(`收到报告 ID: ${reportId}`, reportData);
  
  // 特殊处理：如果设置了 pendingJsonRequest，尝试解析 JSON
  if (pendingJsonRequest.value && reportId === 0) {
    try {
      const jsonString = new TextDecoder().decode(reportData.subarray(1));
      const jsonData = JSON.parse(jsonString);
      
      deviceJson.value = jsonData;
      pendingJsonRequest.value.resolve(jsonData);
      pendingJsonRequest.value = null;
    } catch (error) {
      pendingJsonRequest.value.reject(error);
      pendingJsonRequest.value = null;
    }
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

  // 设置管理方法
  const loadSettings = () => {
    const saved = localStorage.getItem('keyboardSettings')
    if (saved) {
      try {
        const settings = JSON.parse(saved)
        // 加载常规设置
        soundEnabled.value = settings.soundEnabled ?? true
        volume.value = settings.volume ?? 70
        soundType.value = settings.soundType ?? 'mechanical'
        responseDelay.value = settings.responseDelay ?? 50
        enableMacro.value = settings.enableMacro ?? true
        rgbEffects.value = settings.rgbEffects ?? false
        autoConnect.value = settings.autoConnect ?? true
        
        // 加载设备状态
        if ( settings.autoConnect) {
          autoConnect.value = true;
        }
      } catch (e) {
        console.error('加载设置失败', e)
      }
    }
    // 加载宏设置
    loadMacros()
  }
  
const saveSettings = async () => {
  try {
    // 尝试获取设备 JSON
    console.log("尝试获取设备 JSON...")
    const jsonData = await keyboard.fetchDeviceJson()
    
    // 保存设置
    keyboard.saveSettings()
    ElMessage.success('设置已保存')
  } catch (error) {
    console.error('保存设置失败:', error)
    ElMessage.error(`保存失败: ${error.message}`)
  }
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

   onMounted(() => {
    if (navigator.hid) {
      setupHIDListeners();
    }
  });

  return {
    // 状态
    connected,
    isRefreshing,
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
  jsonError,
    fetchDeviceJson,
    // 方法
    connectDevice,
    disconnectDevice,
    loadSettings,
    saveSettings,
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