<template>
  <div class="settings-container">
    <div class="settings-header">
      <h2><i class="el-icon-setting"></i> 键盘设置</h2>
      <el-divider />
    </div>

    <!-- 设置主区域 -->
    <div class="settings-main">
      <!-- 声音设置卡片 -->
      <el-card class="setting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-headset"></i>
            <span>系统</span>
          </div>
        </template>

        <div class="setting-item">
          <el-button type="success" @click="showFirmwareDialog = true">更新固件</el-button>
        </div>
      </el-card>

      <!-- 设备设置卡片 -->
      <el-card class="setting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-connection"></i>
            <span>设备连接设置</span>
          </div>
        </template>

        <!-- 修改设备连接部分 -->
        <div class="setting-item">
          <span class="label">设备状态：</span>
          <el-tag :type="!useUserstore.isConnecting ? 'success' : 'danger'">
            {{ !useUserstore.isConnecting ? '已连接' : '未连接' }}
          </el-tag>
          <span v-if="!useUserstore.isConnecting" class="device-info">
            {{ useUserstore.keyboard.name }}
          </span>
        </div>

        <div class="setting-item">
          <el-button type="success" @click="connectDevice" :disabled="!useUserstore.isConnecting"
            :loading="isConnected">
            <i class="el-icon-link"></i>
            {{ isConnected ? '连接中...' : '连接设备' }}
          </el-button>
          <el-button type="danger" @click="disconnectDevice" :disabled="useUserstore.isConnecting">
            <i class="el-icon-close"></i> 断开连接
          </el-button>
        </div>
        <span v-if="useUserstore.isConnecting">{{ deviceStatus }}</span>
      </el-card>


      <!-- 其他设置卡片 -->
            <el-card class="get-config">
        <template #header>
          <div class="card-header">
            <i class="el-icon-connection"></i>
            <span>获取配置</span>
          </div>
        </template>
        <el-row style="background:#fff;padding:16px 16px 0;margin-bottom:32px;">
          <div style="margin-top: 20px;">
            <el-input type="textarea" :rows="5" placeholder="输入要发送的数据（16进制，用空格分隔，例如：01 A2 B3 ...）" v-model="inputData"
              style="margin-bottom: 10px;" />
            <el-button type="success" @click="sendHIDData">发送数据</el-button>
          </div>
          <div v-if="receivedData.length > 0" style="margin-top: 20px;">
            <h4>接收到的数据：</h4>
            <el-input type="textarea" :rows="5" :value="receivedData" readonly />
          </div>
        </el-row>
      </el-card>
    </div>

    <!-- 底部操作栏 -->
    <div class="settings-footer">
      <el-button type="primary" @click="saveSettings">
        <i class="el-icon-check"></i> 保存设置
      </el-button>
      <el-button @click="resetSettings">
        <i class="el-icon-refresh-left"></i> 恢复默认
      </el-button>
    </div>
  </div>
      <el-dialog v-model="showFirmwareDialog" title="固件更新" width="80vw" style="margin-top: 20px;">
        <div class="firmware-update-dialog">
          <el-upload
            class="firmware-upload"
            drag
            action=""
            :auto-upload="false"
            :on-change="handleFirmwareFileChange"
            :show-file-list="false"
            accept=".ykm"
          >
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">
              拖拽固件文件到此处或 <em>点击选择</em>
            </div>
            <template #tip>
              <div class="el-upload__tip">
                仅支持 .ykm 格式的固件文件
              </div>
            </template>
          </el-upload>

          <div v-if="selectedFirmware" class="firmware-info">
            <h4>选中的固件:</h4>
            <p>{{ selectedFirmware.name }}</p>
            <p>大小: {{ (selectedFirmware.size / 1024).toFixed(2) }} KB</p>
            <p v-if="firmwareBuildDate">构建日期: {{ firmwareBuildDate }}</p>
          </div>

          <div class="progress-section" v-if="flashingInProgress">
            <p>刷写进度:</p>
            <el-progress :percentage="flashProgress" :status="flashStatus" />
            <p class="log-output">{{ flashLog }}</p>
          </div>

          <div class="dialog-buttons" style="height: 100px; overflow: auto;">
            <el-button 
              type="primary" 
              :disabled="!selectedFirmware || flashingInProgress"
              @click="startFlashing"
            >
              开始刷写
            </el-button>
            <el-button @click="showFirmwareDialog = false">取消</el-button>
          </div>
        </div>
      </el-dialog>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useKeyboardStore } from '@/stores/keyboardStore'
import { JosnGet } from "@/api/josnget";
import useUserStore from '@/stores/useUserStore'

const useUserstore = useUserStore();
const keyboard = useKeyboardStore()
const isConnected = ref(false);
// 设备状态相关
const deviceStatus = ref('')
const configData = ref(null)
const MSG_LEN = 32
const inputData = ref('')
const receivedData = ref('')

// 固件更新相关状态
const showFirmwareDialog = ref(false)
const selectedFirmware = ref(null)
const firmwareBuildDate = ref('')
const flashProgress = ref(0)
const flashStatus = ref('')
const flashLog = ref('')
const flashingInProgress = ref(false)

// 处理固件文件选择
const handleFirmwareFileChange = (file) => {
  selectedFirmware.value = file.raw
  firmwareBuildDate.value = ''
  flashLog.value = ''
  
  // 读取文件并验证基本信息
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const firmwareData = new Uint8Array(e.target.result)
      validateFirmware(firmwareData)
    } catch (error) {
      ElMessage.error('文件读取失败: ' + error.message)
    }
  }
  reader.readAsArrayBuffer(file.raw)
}

// 验证固件文件
const validateFirmware = async (firmwareData) => {
  // 检查文件头签名
  const signature = String.fromCharCode(...firmwareData.slice(0, 8))
  if (signature !== "VIALFW00" && signature !== "VIALFW01") {
    ElMessage.error('无效的固件签名')
    return false
  }

  // 提取构建时间戳
  const timestampData = firmwareData.slice(16, 24)
  let timestamp = 0
  for (let i = 0; i < 8; i++) {
    timestamp += timestampData[i] * Math.pow(256, i)
  }
  
  const buildDate = new Date(timestamp * 1000)
  firmwareBuildDate.value = buildDate.toUTCString()
  addLog(`固件构建日期: ${firmwareBuildDate.value}`)
  const expectedHash = firmwareData.slice(32, 64)
  const payload = firmwareData.slice(64)
  const actualHash = await crypto.subtle.digest('SHA-256', payload)
  const actualHashArray = new Uint8Array(actualHash)
  let hashesMatch = true
  for (let i = 0; i < 32; i++) {
    if (expectedHash[i] !== actualHashArray[i]) {
      hashesMatch = false
      break
    }
  }
  if (!hashesMatch) {
    ElMessage.error('固件完整性校验失败')
    return false
  }
  addLog('固件验证通过')
  return true
}

// 添加日志
const addLog = (message) => {
  const timestamp = new Date().toLocaleTimeString()
  flashLog.value += `[${timestamp}] ${message}\n`
}

// 开始刷写固件
const startFlashing = async () => {
  if (!selectedFirmware.value) {
    ElMessage.error('请先选择固件文件')
    return
  }

  
  flashingInProgress.value = true
  flashProgress.value = 0
  flashStatus.value = ''
  flashLog.value = ''
  
  try {
    const reader = new FileReader()
    reader.onload = async (e) => {
      const firmwareData = new Uint8Array(e.target.result)
      await flashFirmware(firmwareData)
    }
    reader.readAsArrayBuffer(selectedFirmware.value)
  } catch (error) {
    addLog(`错误: ${error.message}`)
    flashStatus.value = 'exception'
    flashingInProgress.value = false
  }
}

const setBootloader =async () => {
  const command = new Uint8Array(32);
  command[0] = 0x39; 
  if(useUserstore.hidDevice && useUserstore.hidDevice.opened){
      await useUserstore.hidDevice.sendReport(0x0, command);
  }
  addLog('等待设备进入Bootloader模式...');
  await new Promise(resolve => setTimeout(resolve, 2000));
    const devices = await navigator.hid.getDevices();
    console.log(devices);
    
    const bootloaderDevice = devices.find(device => 
      device.vendorId === 0x1234 && device.productId === 0x5678
    );
      if (!bootloaderDevice) {
    addLog('未找到Bootloader设备，请确保设备已进入Bootloader模式');
    throw new Error('未找到Bootloader设备');
  }
  
    useUserstore.hidDevice = bootloaderDevice;
    addLog(`找到Bootloader设备: ${bootloaderDevice.productName}`);
    
    await sleep1Seconds();
    if (devices.length === 0) {
      deviceStatus.value = "未选择任何设备"
      return
    }
}

// 刷写固件
const flashFirmware = async (firmwareData) => {
  addLog('准备刷写...')
  if(!useUserstore.hidDevice.opened){
    await useUserstore.hidDevice.open()
  }

  await  setBootloader();
  
  
  // 验证固件
  if (!validateFirmware(firmwareData)) {
    throw new Error('固件验证失败')
  }
  
  // 检查Bootloader版本
  addLog('检查Bootloader版本...')
  console.log('检查Bootloader版本...');
  const versionCmd = new Uint8Array(64)
  versionCmd.set([0x56, 0x43, 0x00]) // "VC\x00"
  const repsont =  await sendHidReportWithRetry(versionCmd)
  console.log(repsont);
  
  // 接收版本响应
  const versionResponse = await waitForHidResponse(1000)
  const bootloaderVersion = versionResponse[0]
  addLog(`Bootloader版本: ${bootloaderVersion}`)
  
  if (bootloaderVersion !== 0 && bootloaderVersion !== 1) {
    throw new Error('不支持的Bootloader版本')
  }
  
  // 获取设备UID
  const uidCmd = new Uint8Array(64)
  uidCmd.set([0x56, 0x43, 0x01]) // "VC\x01"
  await sendHidReportWithRetry(uidCmd)
  
  const uidResponse = await waitForHidResponse(1000)
  const deviceUid = uidResponse.slice(0, 8)
  const firmwareUid = firmwareData.slice(8, 16)
  
  addLog(`设备UID: ${arrayToHexString(deviceUid)}`)
  addLog(`固件UID: ${arrayToHexString(firmwareUid)}`)
  
  // 检查UID是否匹配
  let uidsMatch = true
  for (let i = 0; i < 8; i++) {
    if (deviceUid[i] !== firmwareUid[i]) {
      uidsMatch = false
      break
    }
  }
  
  if (!uidsMatch) {
    throw new Error('固件与设备不匹配')
  }
  
  // 开始刷写
  addLog('开始刷写固件...')
  const payload = firmwareData.slice(64)
  const chunkSize = 64
  const totalChunks = Math.ceil(payload.length / chunkSize)
  
  const flashStartCmd = new Uint8Array(64)
  flashStartCmd.set([0x56, 0x43, 0x02]) // "VC\x02"
  // 添加长度信息 (小端序)
  flashStartCmd[3] = totalChunks & 0xFF
  flashStartCmd[4] = (totalChunks >> 8) & 0xFF
  
  await sendHidReportWithRetry(flashStartCmd)
  
  // 发送固件数据
  for (let i = 0; i < totalChunks; i++) {
    const chunk = new Uint8Array(64)
    const start = i * chunkSize
    const end = Math.min(start + chunkSize, payload.length)
    chunk.set(payload.slice(start, end))
    
    await sendHidReportWithRetry(chunk)
    
    // 更新进度
    flashProgress.value = Math.floor((i + 1) / totalChunks * 100)
    addLog(`刷写进度: ${flashProgress.value}%`)
  }
  
  // 重启设备
  addLog('重启设备...')
  const rebootCmd = new Uint8Array(64)
  rebootCmd.set([0x56, 0x43, 0x03]) // "VC\x03"
  await sendHidReportWithRetry(rebootCmd)
  
  addLog('刷写完成!')
  flashStatus.value = 'success'
  ElMessage.success('固件刷写成功')
  
  // 等待一段时间后关闭对话框
  setTimeout(() => {
    showFirmwareDialog.value = false
    flashingInProgress.value = false
  }, 2000)
}

// 带重试的HID报告发送
const sendHidReportWithRetry = async (data, retries = 200) => {
  if (data.length !== 64) {
    throw new Error('无效的数据长度')
  }
  for (let i = 0; i < retries; i++) {
      await useUserstore.hidDevice.sendReport(0x0, data)
      return true
  }
  return false
}

// 等待HID响应
const waitForHidResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('设备响应超时'))
    }, timeout)
    
    const handler = (event) => {
      clearTimeout(timer)
      useUserstore.hidDevice.removeEventListener('inputreport', handler)
      resolve(new Uint8Array(event.data.buffer))
    }
    
    useUserstore.hidDevice.addEventListener('inputreport', handler)
  })
}

// 将数组转换为十六进制字符串
const arrayToHexString = (array) => {
  return Array.from(array)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join(' ')
}

// 设备连接函数
const connectDevice = async () => {
  try {
    isConnected.value = true;
    deviceStatus.value = "正在请求设备..."
    const devices = await navigator.hid.requestDevice({
        filters: [{ usagePage: 0xff60, usage: 0x61 },{ usagePage: 0xda10, usage: 0x18 },{ vendorId: 0x1234, productId: 0x5678 }]
    })
    if (devices.length === 0) {
      deviceStatus.value = "未选择任何设备"
      return
    }
    useUserstore.hidDevice = devices[0]
    useUserstore.name = useUserstore.hidDevice.productName;
    deviceStatus.value = `正在连接设备: ${useUserstore.hidDevice.productName}...`
    if(!useUserstore.hidDevice.opened){
        await useUserstore.hidDevice.open()
    }   
    useUserstore.hidDevice
    deviceStatus.value = `已连接设备: ${useUserstore.hidDevice.productName}`
    await sleep1Seconds();
    const hexString = inputData.value.trim()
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
    await sleep1Seconds();
    await fetchConfig();
    await sleep1Seconds();
    await sendSpecificCommand();
    if (useUserstore.keyboard) {
         ElMessage.success('设备连接成功');
         useUserstore.init = false;
         useUserstore.isConnecting = false;
    } else {
        throw new Error("键盘配置数据获取失败");
    }
  } catch (error) {
    console.error("键盘连接失败：", error);
    ElMessage.error(`连接失败: ${error.message || "未知错误"}`);
  } finally {
    isConnected.value = false;
  }
};

const sendHIDData = async () => {
    const hexString = inputData.value.trim()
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
      receivedData.value = Array.from(data)
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join(' ')
    })    
}

const sendSpecificCommand = async () => {
  try {
    const command = new Uint8Array(32);
    command[0] = 0x11; 
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForSpecificResponse(1000);
    if (response && response.length >= 2 && response[0] === 0x11) {
      useUserstore.maxtier = response[1];
    }
  } catch (error) {
    console.error("发送特定命令失败:", error);
  }
};

const disconnectDevice = async () => {
  useUserstore.reset();
  isConnected.value = false;
  ElMessage.info('设备已断开')
}

const fetchConfig = async () => {
  configData.value = null
  deviceStatus.value = "正在获取配置..."
  try {
    const sizeCmd = new Uint8Array([0xFE, 0x01])
    await useUserstore.hidDevice.sendReport(0x0, sizeCmd)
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
      await useUserstore.hidDevice.sendReport(0x0, blockCmd)
      const packet = await waitForDeviceResponse(1000)
      if (!packet) {
        throw new Error(`获取数据块 ${block} 失败：超时`)
      }
      const chunk = packet.slice(0, Math.min(remaining, MSG_LEN))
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
        const payloadArray = Array.from(payload);
        const result = await JosnGet(payloadArray);
        useUserstore.keyboard = result.data
        deviceStatus.value = "连接成功"
      } catch (e) {
        configData.value = { error: "解析JSON失败", raw: Array.from(payload) }
        ElMessage.warning("配置获取成功但解析失败")
      }
    }
  } catch (error) {
    console.error("获取配置失败:", error)
    ElMessage.error(`获取配置失败: ${error.message}`)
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
      useUserstore.hidDevice.removeEventListener("inputreport", handler)
      resolve(new Uint8Array(event.data.buffer))
    }
    useUserstore.hidDevice.addEventListener("inputreport", handler)
  })
}

const waitForSpecificResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("响应超时"));
      useUserstore.hidDevice.removeEventListener("inputreport", handler);
    }, timeout);
    const handler = (event) => {
      const data = new Uint8Array(event.data.buffer);
      // 检查是否是期望的响应 (第一个字节为0x11)
      if (data.length > 0 && data[0] === 0x11) {
        clearTimeout(timer);
        resolve(data);
        useUserstore.hidDevice.removeEventListener("inputreport", handler);
      }
    };
    useUserstore.hidDevice.addEventListener("inputreport", handler);
  });
};

// 保存设置
const saveSettings = () => {
  // keyboard.saveSettings()
  ElMessage.success('设置已保存')
}

// 重置设置
const resetSettings = () => {
  ElMessageBox.confirm('确定要恢复默认设置吗?', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    keyboard.resetSettings()
    ElMessage.success('已恢复默认设置')
  })
}

// 事件处理
const handleSoundToggle = (val) => {
  console.log(`按键音 ${val ? '启用' : '禁用'}`)
}

const handleVolumeChange = (val) => {
  console.log(`音量调整为: ${val}%`)
}

const handleSoundTypeChange = (val) => {
  console.log(`音效类型切换为: ${val}`)
}

const handleDeviceChange = (val) => {
  console.log(`选中设备: ${val}`)
}

const handleAutoConnectChange = (val) => {
  console.log(`自动连接 ${val ? '启用' : '禁用'}`)
}

const handleDelayChange = (val) => {
  console.log(`响应延迟设置为: ${val}ms`)
}

const handleMacroToggle = (val) => {
  console.log(`宏功能 ${val ? '启用' : '禁用'}`)
}




function sleep1Seconds() {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve();
    }, 100);
  });
}
</script>

<style scoped>
.settings-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.settings-header {
  margin-bottom: 20px;
  text-align: center;
}

.settings-header h2 {
  color: #303133;
  font-size: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.settings-header i {
  margin-right: 10px;
  font-size: 28px;
}

.settings-main {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.setting-card {
  border-radius: 8px;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  align-items: center;
  font-weight: bold;
  font-size: 16px;
}

.card-header i {
  margin-right: 8px;
  font-size: 18px;
}

.setting-item {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.setting-item .label {
  min-width: 100px;
  margin-right: 10px;
  color: #606266;
}

.settings-footer {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

.el-select {
  flex: 1;
  min-width: 200px;
  margin-right: 10px;
}

.el-slider {
  flex: 1;
  min-width: 200px;
}

@media (max-width: 768px) {
  .settings-main {
    grid-template-columns: 1fr;
  }

  .setting-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .setting-item .label {
    margin-bottom: 8px;
  }

  .el-select,
  .el-slider {
    width: 100%;
    margin-right: 0;
    margin-bottom: 10px;
  }
}

.firmware-update-dialog{
  height:80vh;
}
</style>