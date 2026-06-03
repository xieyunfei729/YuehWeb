<template>
  <div class="settings-container">
    <div class="settings-header">
      <h2><i class="el-icon-setting"></i> 键盘设置</h2>
      <el-divider />
    </div>

    <!-- 设置主区域 -->
    <div class="settings-main">
      <el-card class="setting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-headset"></i>
            <span>设备信息</span>
          </div>
        </template>

        <div class="setting-item">
          <!-- 设备信息显示 -->
          <div class="device-info-section" v-if="deviceInfo">
            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">VID:</span>
                <span class="info-value">{{ formatHex(deviceInfo.vid) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">PID:</span>
                <span class="info-value">{{ formatHex(deviceInfo.pid) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">设备类型:</span>
                <span class="info-value">{{ deviceInfo.deviceType }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">三模芯片:</span>
                <span class="info-value">{{ deviceInfo.wirelessChip }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">MCU:</span>
                <span class="info-value">{{ deviceInfo.mcu }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">硬件版本:</span>
                <span class="info-value">{{ deviceInfo.hardwareVersion }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">软件版本:</span>
                <span class="info-value">{{ deviceInfo.softwareVersion }}</span>
              </div>
            </div>
          </div>
          <div v-else class="no-device-info">
            <el-empty description="未获取到设备信息" :image-size="80">
              <el-button type="primary" @click="refreshDeviceInfo">刷新设备信息</el-button>
            </el-empty>
          </div>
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
          <span style="color: #FDFDFD; margin-left: 10px;" v-if="!useUserstore.isConnecting" class="device-info">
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
      <el-card class="setting-card">

      <el-button type="success" @click="downloadYkmFile()">下载上位机文件</el-button>
        <template #header>
          <div class="card-header">
            <i class="el-icon-connection"></i>
            <span>更新固件</span>
          </div>
        </template>
        <el-button type="success" @click="getFirmwareDialog" :disabled="useUserstore.isConnecting">更新固件</el-button>
        <!-- <el-row style="background:#fff;padding:16px 16px 0;margin-bottom:32px;">
          <div style="margin-top: 20px;">
            <el-input type="textarea" :rows="5" placeholder="输入要发送的数据（16进制，用空格分隔，例如：01 A2 B3 ...）" v-model="inputData"
              style="margin-bottom: 10px;" />
            <el-button type="success" @click="sendHIDData">发送数据</el-button>
          </div>
          <div v-if="receivedData.length > 0" style="margin-top: 20px;">
            <h4>接收到的数据：</h4>
            <el-input type="textarea" :rows="5" :value="receivedData" readonly />
          </div>
        </el-row> -->
      </el-card>
    </div>

    <!-- 底部操作栏 -->
    <!-- <div class="settings-footer">
      <el-button type="primary" @click="saveSettings">
        <i class="el-icon-check"></i> 保存设置
      </el-button>
      <el-button @click="resetSettings">
        <i class="el-icon-refresh-left"></i> 恢复默认
      </el-button>
    </div> -->
  </div>
  <el-dialog v-model="useUserstore.showFirmwareDialog" title="固件更新" width="80vw" class="firmware-dialog"  style="margin-top: 10px; min-height: 91vh;">
    <div class="steps-container">
      <el-steps :active="currentStep" align-center>
        <el-step title="选择固件" description="上传固件文件" />
        <el-step title="设备准备" description="进入Bootloader模式" />
        <el-step title="刷写中" description="正在更新固件" />
        <el-step title="完成" description="刷写成功" />
      </el-steps>
    </div>

    <el-divider />

    <!-- 步骤1: 选择固件 -->
    <div v-if="currentStep === 1" class="step-content">
      <div class="upload-section">
        <el-upload
          class="firmware-upload"
          drag
          action=""
          :auto-upload="false"
          :on-change="handleFirmwareFileChange"
          :show-file-list="false"
          accept=".ykm"
        >
          <div class="upload-area">
            <el-icon class="upload-icon"><upload-filled /></el-icon>
            <div class="upload-text">
              <p class="main-text">拖拽固件文件到此处</p>
              <p class="sub-text">或 <em>点击选择文件</em></p>
            </div>
          </div>
          <template #tip>
            <div class="upload-tip">
              <el-icon><info-filled /></el-icon>
              仅支持 .ykm 格式的固件文件
            </div>
          </template>
        </el-upload>
      </div>

      <div v-if="selectedFirmware" class="firmware-info-card">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <el-icon><document /></el-icon>
              <span>固件信息</span>
            </div>
          </template>
          <div class="info-content">
            <div class="info-item">
              <span class="label">文件名:</span>
              <span class="value">{{ selectedFirmware.name }}</span>
            </div>
            <div class="info-item">
              <span class="label">文件大小:</span>
              <span class="value">{{ (selectedFirmware.size / 1024).toFixed(2) }} KB</span>
            </div>
            <div v-if="firmwareBuildDate" class="info-item">
              <span class="label">构建日期:</span>
              <span class="value">{{ firmwareBuildDate }}</span>
            </div>
            <div class="info-item">
              <span class="label">设备兼容性:</span>
              <el-tag :type="firmwareValidated ? 'success' : 'danger'" size="small">
                <el-icon v-if="firmwareValidated"><success-filled /></el-icon>
                <el-icon v-else><circle-close-filled /></el-icon>
                {{ firmwareValidated ? '兼容' : '不兼容' }}
              </el-tag>
            </div>
            <div class="info-item" v-if="firmwareValidated">
              <el-tag type="success" size="small">
                <el-icon><success-filled /></el-icon>
                固件验证通过
              </el-tag>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 步骤2: 设备准备 -->
    <div v-if="currentStep === 2" class="step-content">
      <div class="device-prepare"  v-if="isBootloader">
        <el-alert
          title="设备准备中"
          type="info"
          :closable="false"
          description="请确保设备已进入Bootloader模式，系统正在尝试连接设备..."
        />
        <div class="device-status">
          <el-icon class="loading-icon"><loading /></el-icon>
          <p>{{ deviceStatusMessage }}</p>
        </div>
      </div>
      <div class="device-prepare"  v-else>
        <el-alert
          title="连接成功"
          type="success"
          :closable="false"
          description="成功进入Bootloader模式"
        />
      </div>
    </div>

    <!-- 步骤3: 刷写中 -->
    <div v-if="currentStep === 3" class="step-content">
      <div class="flashing-progress">
        <div class="progress-header">
          <h4>刷写进度</h4>
          <el-tag :type="flashStatus === 'success' ? 'success' : flashStatus === 'exception' ? 'danger' : 'primary'">
            {{ flashStatus === 'success' ? '完成' : flashStatus === 'exception' ? '失败' : '进行中' }}
          </el-tag>
        </div>
        
        <el-progress 
          :percentage="flashProgress" 
          :status="flashStatus"
          :stroke-width="16"
          :text-inside="true"
          striped
          :striped-flow="flashingInProgress"
        />
        <div class="log-container">
          <div class="log-header">
            <span>操作日志</span>
            <el-button size="small" @click="clearLog" :icon="Delete">清空</el-button>
          </div>
          <div class="log-content">
            <pre>{{ flashLog }}</pre>
          </div>
        </div>
      </div>
    </div>

    <!-- 步骤4: 完成 -->
    <div v-if="currentStep === 4" class="step-content">
      <div class="completion-section">
        <el-result
          icon="success"
          title="固件刷写成功"
          sub-title="设备将在几秒后重启，请勿断开连接"
        >
          <template #extra>
            <el-button type="primary" @click="useUserstore.showFirmwareDialog = false">完成</el-button>
          </template>
        </el-result>
      </div>
    </div>

    <el-divider />

    <!-- 底部按钮 -->
    <div class="dialog-footer">
      <el-button 
        v-if="currentStep > 1" 
        @click="previousStep"
        :disabled="flashingInProgress"
      >
        <el-icon><arrow-left /></el-icon>
        上一步
      </el-button>
      
      <el-button 
        v-if="currentStep === 1 && selectedFirmware && firmwareValidated" 
        type="primary" 
        @click="setBootloader"
        :loading="stepLoading"
      >
        下一步
        <el-icon><arrow-right /></el-icon>
      </el-button>
      
      <el-button 
        v-if="currentStep === 2" 
        type="primary" 
        @click="startFlashing"
        :loading="flashingInProgress"
        :disabled="isBootloader"
      >
        下一步
      </el-button>
      
      <el-button 
        v-if="currentStep === 3 && flashStatus === 'exception'" 
        type="danger" 
        @click="retryFlashing"
      >
        <el-icon><refresh /></el-icon>
        重试
      </el-button>
      
      <el-button 
        @click="useUserstore.showFirmwareDialog = false"
        :disabled="flashingInProgress && flashStatus !== 'exception'"
      >
        取消
      </el-button>
    </div>
  </el-dialog>
      <el-dialog v-model="initbootloader">
        <el-card class="setting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-connection"></i>
            <span>首次连接固件</span>
          </div>
        </template>
        <div class="setting-item">
          <span class="label">设备状态：</span>
          <el-button style="margin-left: 30px;" type="success" @click="setinitbootloader"
            :loading="isConnected">
            <i class="el-icon-link"></i>
            {{ isConnected ? '连接中...' : '连接设备' }}
          </el-button>
        </div>
        <el-alert title="需要手动连接一次设备才能启用自动连接" type="info" :closable="false"
        show-icon style="margin-top: 10px;" />
      </el-card>
    </el-dialog>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { JosnGet } from "@/api/josnget";
import useUserStore from '@/stores/useUserStore'

const useUserstore = useUserStore();
const isConnected = ref(false);
// 设备状态相关
const deviceStatus = ref('')
const configData = ref(null)
const MSG_LEN = 32
const inputData = ref('')
const receivedData = ref('')

const deviceInfo = ref(null)

// 固件更新相关状态
const selectedFirmware = ref(null)
const firmwareBuildDate = ref('')
const flashProgress = ref(0)
const flashStatus = ref('')
const flashLog = ref('')
const flashingInProgress = ref(false)
const currentStep = ref(1)
const stepLoading = ref(false)
const firmwareValidated = ref(false)
const isBootloader = ref(true)
const deviceStatusMessage = ref('等待设备连接...')
const initbootloader = ref(false);
const stemter = ref(false);

// 本地存储的key常量
const STORAGE_KEYS = {
  DEVICE_INFO: 'keyboard_device_info',
  PROJECT_DATA: 'keyboard_project_data',
  DEVICE_UID: 'keyboard_device_uid'
}

// 保存设备信息到本地存储
const saveDeviceInfoToStorage = (info) => {
  if (info) {
    localStorage.setItem(STORAGE_KEYS.DEVICE_INFO, JSON.stringify(info))
  }
}

// 从本地存储获取设备信息
const getDeviceInfoFromStorage = () => {
  const stored = localStorage.getItem(STORAGE_KEYS.DEVICE_INFO)
  if (stored) {
    try {
      return JSON.parse(stored)
    } catch (e) {
      // console.error('解析设备信息失败', e)
      return null
    }
  }
  return null
}

// 保存Project数据到本地存储
const saveProjectToStorage = (projectData) => {
  if (projectData && projectData.length) {
    const serialized = Array.from(projectData)
    localStorage.setItem(STORAGE_KEYS.PROJECT_DATA, JSON.stringify(serialized))
  }
}

// 从本地存储获取Project数据
const getProjectFromStorage = () => {
  const stored = localStorage.getItem(STORAGE_KEYS.PROJECT_DATA)
  if (stored) {
    try {
      const parsed = JSON.parse(stored)
      return new Uint8Array(parsed)
    } catch (e) {
      // console.error('解析Project数据失败', e)
      return null
    }
  }
  return null
}

// 保存设备UID到本地存储
const saveDeviceUidToStorage = (uid) => {
  if (uid && uid.length) {
    const serialized = Array.from(uid)
    localStorage.setItem(STORAGE_KEYS.DEVICE_UID, JSON.stringify(serialized))
  }
}

// 从本地存储获取设备UID
const getDeviceUidFromStorage = () => {
  const stored = localStorage.getItem(STORAGE_KEYS.DEVICE_UID)
  if (stored) {
    try {
      const parsed = JSON.parse(stored)
      return new Uint8Array(parsed)
    } catch (e) {
      // console.error('解析设备UID失败', e)
      return null
    }
  }
  return null
}

// 清除所有设备相关的本地存储
const clearDeviceStorage = () => {
  localStorage.removeItem(STORAGE_KEYS.DEVICE_INFO)
  localStorage.removeItem(STORAGE_KEYS.PROJECT_DATA)
  localStorage.removeItem(STORAGE_KEYS.DEVICE_UID)
}

// 格式化十六进制显示
const formatHex = (value) => {
  if (value === undefined || value === null) return 'N/A'
  return '0x' + value.toString(16).toUpperCase().padStart(2, '0')
}

// 解析设备类型
const parseDeviceType = (pidLow) => {
  if (pidLow === undefined || pidLow === null) return '未知'
  return (pidLow & 0x80) ? '磁轴' : '机械'
}

// 解析芯片信息
const parseChipInfo = (chipHigh) => {
  if (chipHigh === undefined || chipHigh === null) return { wirelessChip: '未知', mcu: '未知' }
  
  const wirelessChipCode = (chipHigh >> 4) & 0x0F
  const mcuCode = chipHigh & 0x0F
  
  const wirelessChipMap = {
    0: '无三模',
    1: 'CH592F'
  }
  
  const mcuMap = {
    1: 'APM32F465'
  }
  
  return {
    wirelessChip: wirelessChipMap[wirelessChipCode] || `未知(${wirelessChipCode})`,
    mcu: mcuMap[mcuCode] || `未知(${mcuCode})`
  }
}

// 解析硬件版本
const parseHardwareVersion = (hardwareByte) => {
  if (hardwareByte === undefined || hardwareByte === null) return 'N/A'
  const major = (hardwareByte >> 4) & 0x0F
  const minor = hardwareByte & 0x0F
  return `V${major}.${minor}`
}

// 刷新设备信息
const refreshDeviceInfo = async () => {
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    ElMessage.warning('请先连接设备')
    return
  }
  await getProject()
}

// 解析设备信息
const parseDeviceInfo = (param) => {
  if (!param || param.length < 11) {
    return null
  }
  
  // 检查响应是否成功
  if (param[0] !== 0x28 || param[1] !== 0x35) {
    return null
  }
  
  const vid = (param[4] << 8) | param[3]  // VID_H + VID_L
  const pid = (param[6] << 8) | param[5]  // PID_H + PID_L
  const chipInfo = parseChipInfo(param[8]) // CHIP_H
  
  const info = {
    vid: vid,
    pid: pid,
    deviceType: parseDeviceType(param[5]), // PID_L 的 Bit7
    wirelessChip: chipInfo.wirelessChip,
    mcu: chipInfo.mcu,
    hardwareVersion: parseHardwareVersion(param[9]),
    softwareVersion: param[10] !== undefined && param[10] !== null ? `V${param[10]}` : 'N/A',
    rawData: Array.from(param).map(b => '0x' + b.toString(16).padStart(2, '0')).join(' ')
  }
  
  // 保存到本地存储
  saveDeviceInfoToStorage(info)
  
  return info
}

// 初始化加载本地存储的设备信息
const loadDeviceInfoFromStorage = () => {
  const storedInfo = getDeviceInfoFromStorage()
  if (storedInfo) {
    deviceInfo.value = storedInfo
    return true
  }
  return false
}

const previousStep = () => {
  if (currentStep.value > 1) {
    currentStep.value--
  }
}

onMounted(() => {
  // 尝试从本地存储加载设备信息
  loadDeviceInfoFromStorage()
  getProject();
});

function downloadYkmFile() {
    window.open('https://www.yuehperi.cn/download/', '_blank');
}

const clearLog = () => {
  flashLog.value = ''
}

const retryFlashing = () => {
  currentStep.value = 2
  startFlashing()
}

const getFirmwareDialog = async() => {
  useUserstore.showFirmwareDialog = true;
}

const setinitbootloader = async () => {
    const devices = await navigator.hid.requestDevice({
      filters: [{ vendorId: 0x1234, productId: 0x5678 }]
    })
    if (devices[0]) {
      localStorage.setItem('bootloader', 1);
      useUserstore.showFirmwareDialog = true
      initbootloader.value = false;
      await new Promise(resolve => setTimeout(resolve, 500));
      currentStep.value--;
      stemter.value = true;
      
      setBootloader();
    }
}

const setBootloader = async () => {
  currentStep.value++
  const command = new Uint8Array(32);
  command[0] = 0x39;
  if(useUserstore.hidDevice && useUserstore.hidDevice.opened && !stemter.value){
      await useUserstore.hidDevice.sendReport(0x0, command);
  }
  stemter.value = false;
  
  let index = ref(1);
  const init = localStorage.getItem('bootloader');
  
  if(init == 1){
    while(index.value < 100){
      index.value++
      
      await new Promise(resolve => setTimeout(resolve, 200));
      const devices = await navigator.hid.getDevices();
      const bootloaderDevice = devices.find(device => 
        device.vendorId === 0x1234 && device.productId === 0x5678
      );
      if (bootloaderDevice) {
        useUserstore.hidDevice = bootloaderDevice;
        isBootloader.value = false
        break;
      }
    }
  }else {
    initbootloader.value = true;
  }
}

const handleDialogClose = () => {
  currentStep.value = 1
  selectedFirmware.value = null
  firmwareBuildDate.value = ''
  flashProgress.value = 0
  flashStatus.value = ''
  flashLog.value = ''
  flashingInProgress.value = false
  stepLoading.value = false
  firmwareValidated.value = false
  isBootloader.value = true
  deviceStatusMessage.value = '等待设备连接...'
  deviceStatus.value = ''
}

watch(useUserstore.showFirmwareDialog, (newVal) => {
  if (!newVal) {
    handleDialogClose()
  }
})

// 处理固件文件选择
const handleFirmwareFileChange = (file) => {
  selectedFirmware.value = file.raw
  firmwareBuildDate.value = ''
  flashLog.value = ''
  firmwareValidated.value = false
  
  // 这里开始文件读取
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      // 文件读取完成后的处理
      const firmwareData = new Uint8Array(e.target.result)
      
      // 优先从store获取Project数据，如果没有则从本地存储获取
      let deviceBytes = null
      if (useUserstore.Project && useUserstore.Project.length >= 10) {
        deviceBytes = useUserstore.Project.slice(3, 11)
      } else {
        const storedProject = getProjectFromStorage()
        if (storedProject && storedProject.length >= 10) {
          deviceBytes = storedProject.slice(3, 11)
        }
      }
      
      if (!deviceBytes) {
        ElMessage.error('请先连接设备并获取设备信息')
        return
      }
      
      const deviceTest = Array.from(deviceBytes).map(b => b.toString(16).padStart(2, '0')).join(' ')
      const deviceHex = Array.from(firmwareData.slice(24, 32)).map(b => b.toString(16).padStart(2, '0')).join(' ');
      
      if (deviceHex !== deviceTest) {
        ElMessage.error('固件文件与当前设备不兼容')
        addLog(`固件验证失败: 设备标识不匹配`)
        addLog(`期望: ${deviceTest}`)
        addLog(`实际: ${deviceHex}`)
        firmwareValidated.value = false
        return
      }

      // 这里做一个判断
      if (validateFirmware(firmwareData)) {
        firmwareValidated.value = true
        addLog('固件验证通过，可以开始刷写')
      } else {
        firmwareValidated.value = false
      }
    } catch (error) {
      // ElMessage.error('文件读取失败: ' + error.message)
      // console.error('文件读取错误:', error)
    }
  }
  
  // 这里实际触发文件读取
  reader.readAsArrayBuffer(file.raw)
}

const getProject = async () => {
  try {
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x35;
    await useUserstore.hidDevice.sendReport(0x0, command);
    await waitForResponse();
    let param = await waitForResponse();
    useUserstore.Project = param
    
    // 保存Project数据到本地存储
    if (param && param.length >= 11) {
      saveProjectToStorage(param)
      deviceInfo.value = parseDeviceInfo(param)
    } else {
      ElMessage.error('获取设备信息失败：响应数据不完整')
    }
  } catch (error) {
    // console.error("获取设备信息失败:", error)
    // ElMessage.error('获取设备信息失败')
  }
}

const waitForResponse = async () => {
  return new Promise((resolve, reject) => {
    const handler = (event) => {
      const data = new Uint8Array(event.data.buffer);
      resolve(data);
    };
    useUserstore.hidDevice.addEventListener('inputreport', handler);
    setTimeout(() => {
      useUserstore.hidDevice.removeEventListener('inputreport', handler);
      resolve(null);
    }, 2000);
  });
};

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
  currentStep.value = 3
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

// 刷写固件
const flashFirmware = async (firmwareData) => {
  await sleep1Seconds();
  if(!useUserstore.hidDevice.opened){
    await useUserstore.hidDevice.open()
  }

  const versionCmd = new Uint8Array(64)
  versionCmd.set([0x56, 0x43, 0x00]) // "VC\x00"
  await sendHidReportWithRetry(versionCmd)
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
  
  // 保存设备UID到本地存储
  saveDeviceUidToStorage(deviceUid)
  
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
  addLog('重启设备...')
  const rebootCmd = new Uint8Array(64)
  rebootCmd.set([0x56, 0x43, 0x03]) // "VC\x03"
  await sendHidReportWithRetry(rebootCmd)
  
  addLog('刷写完成!')
  currentStep.value = 4
  flashStatus.value = 'success'
  ElMessage.success('固件刷写成功')
  clearDeviceStorage();
  setTimeout(() => {
    useUserstore.showFirmwareDialog = false
    flashingInProgress.value = false
  }, 5000)
  // useUserstore.hidDevice = undefined;
  useUserstore.isConnecting = true;
  setTimeout(() => {
    window.location.reload()
  }, 2000)
  // await connectDevice();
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
      filters: [{ usagePage: 0xff60, usage: 0x61 },{ usagePage: 0xda10, usage: 0x18 },{ usagePage: 0x1234, usage: 0x5678 }]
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
    // console.error("键盘连接失败：", error);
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
    // console.error("发送特定命令失败:", error);
  }
};

const disconnectDevice = async () => {
  // 断开连接时不清除存储，保留设备信息供下次使用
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
          // console.warn("检测到非标准属性，尝试使用默认值修正");
          properties[0] = 0x03;
        }
        const payloadArray = Array.from(payload);
        const result = await JosnGet(payloadArray);
        useUserstore.keyboard = result.data
        deviceStatus.value = "连接成功"
      } catch (e) {
        configData.value = { error: "解析JSON失败", raw: Array.from(payload) }
      }
    }
  } catch (error) {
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
  background-color: #121212;
  height: 82vh;
  max-width: 70%;
  margin: 0 auto;
  padding: 20px;
  border-radius: 8px;
}

.settings-header {
  background-color: #121212;
  margin-bottom: 20px;
  text-align: center;
}

.settings-header h2 {
  color: #FDFDFD;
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
  background-color: #121212;
  border-radius: 8px;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.1);
}

.card-header {
  height: 15px;
  display: flex;
  align-items: center;
  font-weight: bold;
  font-size: 16px;
  color: #FDFDFD;
}

.device-info-section {
  width: 100%;
}

.device-info-section h4 {
  color: #FDFDFD;
  margin-bottom: 10px;
  font-size: 16px;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 10px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #2d2d2d;
}

.info-label {
  color: #909399;
  font-size: 14px;
}

.info-value {
  color: #FDFDFD;
  font-size: 14px;
  font-family: 'Courier New', monospace;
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
  color: #FDFDFD;
}

.settings-footer {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding-top: 20px;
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

.firmware-dialog {
  .el-dialog__header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    margin: 0;
    
    
    .el-dialog__title {
      color: white;
      font-weight: 600;
    }
    
    .el-dialog__headerbtn {
      top: 20px;
      
      .el-dialog__close {
        color: white;
      }
    }
  }
  
  .el-dialog__body {
    padding: 20px;
    max-height: 70vh;
    overflow-y: auto;
  }
}

.steps-container {
  margin-bottom: 20px;
  
  
  .el-step__title {
    &.is-process {
      color: #667eea;
      font-weight: 500;
    }
  }
}

.step-content {
  min-height: 300px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.upload-section {
  display: flex;
  justify-content: center;
  margin: 10px 0;
}

.firmware-upload {
  width: 100%;
  .el-upload-dragger {
    padding: 10px 20px;
    border-radius: 12px;
    transition: all 0.3s ease;
  }
}

.upload-area {
  text-align: center;
  
  .upload-icon {
    font-size: 48px;
    color: #667eea;
    margin-bottom: 16px;
  }
  
  .upload-text {
    .main-text {
      font-size: 16px;
      font-weight: 500;
      margin: 0 0 8px 0;
      color: #303133;
    }
    
    .sub-text {
      font-size: 14px;
      color: #606266;
      margin: 0;
      
      em {
        color: #667eea;
        font-style: normal;
      }
    }
  }
}

.upload-tip {
  text-align: center;
  margin-top: 5px;
  color: #909399;
  font-size: 12px;
  .el-icon {
    margin-right: 4px;
  }
}

.firmware-info-card {
  margin-top: -30px;
  .card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    
    .el-icon {
      color: #667eea;
    }
    
    span {
      font-weight: 500;
    }
  }
  
  .info-content {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  
  .info-item {
    height: 15px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .label {
      font-weight: 500;
      color: #606266;
    }
    
    .value {
      color: #303133;
    }
  }
}

.device-prepare {
  text-align: center;
  padding: 40px 0;
  
  .device-status {
    margin-top: 20px;
    

    
    p {
      margin-top: 12px;
      color: #606266;
    }
  }
}

.flashing-progress {
  .progress-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }
  
  .progress-details {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
    font-size: 12px;
    color: #909399;
  }
}

.log-container {
  margin-top: 20px;
  border-radius: 8px;
  overflow: hidden;
  
  .log-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background-color: #f5f7fa;
    
    span {
      font-weight: 500;
    }
  }
  
  .log-content {
    max-height: 200px;
    overflow-y: auto;
    padding: 12px 16px;
    background-color: #1e1e1e;
    
    pre {
      margin: 0;
      color: #d4d4d4;
      font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
      font-size: 12px;
      line-height: 1.5;
      white-space: pre-wrap;
    }
  }
}

.completion-section {
  padding: 40px 0;
  text-align: center;
}

.dialog-footer {
  margin-top: -20px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@keyframes rotating {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .firmware-dialog {
    width: 95vw !important;
    margin: 20px auto;
  }
  
  .steps-container {
    .el-steps {
      flex-direction: column;
      gap: 16px;
    }
  }
  
}
</style>