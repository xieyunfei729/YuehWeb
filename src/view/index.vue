<template>
    <el-dialog v-model="useUserstore.init" v-if="!isBootloaderModeNow">
        <el-card class="setting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-connection"></i>
            <span>键盘连接设置</span>
          </div>
        </template>

        <!-- 修改设备连接部分 -->
        <div class="setting-item">
          <span class="label">设备状态：</span>
          <el-tag :type="'danger'">
            {{ '未连接' }}
          </el-tag>
          <span class="device-info">
            {{ deviceInfo }}
          </span>
          <el-button style="margin-left: 30px;" type="success" @click="connectDevice"
            :loading="isConnected">
            <i class="el-icon-link"></i>
            {{ isConnected ? '连接中...' : '连接设备' }}
          </el-button>
          {{ deviceStatus }}
        </div>
      </el-card>
    </el-dialog>
    <div class="common-layout">
        <el-container>
            <el-header style="padding: 0px 0px;"><common-header /></el-header>
            <el-main class="main"><router-view></router-view></el-main>
            <el-header style="padding: 0px 0px; margin-top: -23px;"><common-foot /></el-header>
        </el-container>
    </div>

    <!-- 第一次更新固件对话框 -->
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
        <el-alert title="需要手动连接一次设备才能启用自动更新固件" type="info" :closable="false"
        show-icon style="margin-top: 10px;" />
      </el-card>
    </el-dialog>

    <!-- 设备断开连接对话框 - 只在非bootloader模式下显示 -->
    <el-dialog 
      v-model="noDeviceDialogVisible" 
      :close-on-click-modal="false" 
      :show-close="false"
      width="80%"
      custom-class="device-dialog"
      v-if="!isBootloaderModeNow"
    >
      <div class="dialog-container">
        <div class="dialog-header">
          <i class="el-icon-warning"></i>
          <h2>设备已断开连接</h2>
        </div>
        
        <div class="dialog-content">
          <div class="status-container">
            <div class="status-icon">
              <i class="el-icon-disconnect"></i>
            </div>
            <div class="status-text">
              <h3>未检测到兼容设备</h3>
              <p>请连接您的键盘设备以继续使用应用程序</p>
            </div>
          </div>
          
          <div class="device-graphic">
            <div class="keyboard-icon">
              <i class="el-icon-keyboard"></i>
            </div>
            <div class="connection-line"></div>
            <div class="computer-icon">
              <i class="el-icon-monitor"></i>
            </div>
          </div>
          
          <div class="scanning-indicator">
            <span v-for="n in 3" :key="n" class="dot" :style="{ animationDelay: `${(n-1)*0.5}s` }"></span>
            <span class="scan-text">正在扫描设备...</span>
          </div>
          
          <div class="action-buttons">
            <el-button 
              type="primary" 
              @click="connectDevice" 
              :loading="isConnected"
              class="connect-button"
            >
              <template v-if="isConnected">
                <i class="el-icon-loading"></i> 连接中...
              </template>
              <template v-else>
                <i class="el-icon-link"></i> 连接设备
              </template>
            </el-button>
          </div>
          
          <div class="help-text">
            <p>确保您的键盘已通过USB连接，并且驱动程序已正确安装或是将浏览器的版本升至最新版。</p>
            <p>如果遇到问题，请联系开发人员</p>
          </div>


        </div>
      </div>
      <div class="foot">
        <a href="http://beian.miit.gov.cn">粤ICP备2025466862号-1</a>
      </div>
    </el-dialog>
    <el-dialog v-model="showPermissionGuide" title="首次使用说明" width="500px">
    <div style="text-align: center; padding: 20px;">
      <el-icon :size="60" color="#409EFF"><InfoFilled /></el-icon>
      <h3>需要设备授权</h3>
      <p>首次使用需要点击"连接设备"按钮，<br/>选择您的键盘设备进行授权。</p>
      <p style="color: #909399; font-size: 12px; margin-top: 20px;">
        授权后，浏览器会记住您的设备，下次自动连接。
      </p>
    </div>
    <template #footer>
      <el-button type="primary" @click="showPermissionGuide = false">知道了</el-button>
    </template>
  </el-dialog>
</template>
<script setup>
import CommonHeader from '@/components/CommonHeader.vue';
import CommonFoot from '@/components/CommonFoot.vue';
import useUserStore from '@/stores/useUserStore'
import { ref , onMounted , onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { JosnGet } from "@/api/josnget";
import { useRouter } from 'vue-router';

const noDeviceDialogVisible = ref(false);
const scanTimer = ref(null)
const deviceCheckTimer = ref(null)
const isDeviceConnected = ref(false)
const isBootloaderModeNow = ref(false); // 添加bootloader模式状态

const router = useRouter();
const useUserstore = useUserStore();
const deviceStatus = ref('')
const inputData = ref('fe 02')
const receivedData = ref('')
const configData = ref(null)
const MSG_LEN = 32
const isConnected = ref(false);
const initbootloader = ref(false);
const showPermissionGuide = ref(false);
const STORAGE_KEYS = {
  DEVICE_INFO: 'keyboard_device_info',
  PROJECT_DATA: 'keyboard_project_data',
  DEVICE_UID: 'keyboard_device_uid',
  KEYBOARD_CONFIG: 'keyboard_config_data',
  MAXXTIER: 'keyboard_maxtier'
}

// 保存设备配置到本地存储
const saveKeyboardConfigToStorage = (keyboardData) => {
  if (keyboardData) {
    localStorage.setItem(STORAGE_KEYS.KEYBOARD_CONFIG, JSON.stringify(keyboardData))
  }
}

// 从本地存储获取设备配置
const getKeyboardConfigFromStorage = () => {
  const stored = localStorage.getItem(STORAGE_KEYS.KEYBOARD_CONFIG)
  if (stored) {
    try {
      return JSON.parse(stored)
    } catch (e) {
      return null
    }
  }
  return null
}

// 保存maxtier到本地存储
const saveMaxtierToStorage = (maxtier) => {
  if (maxtier !== undefined && maxtier !== null) {
    localStorage.setItem(STORAGE_KEYS.MAXXTIER, maxtier.toString())
  }
}

// 从本地存储获取maxtier
const getMaxtierFromStorage = () => {
  const stored = localStorage.getItem(STORAGE_KEYS.MAXXTIER)
  if (stored) {
    return parseInt(stored)
  }
  return null
}

// 清除所有设备相关的本地存储
const clearDeviceStorage = () => {
  localStorage.removeItem(STORAGE_KEYS.DEVICE_INFO)
  localStorage.removeItem(STORAGE_KEYS.PROJECT_DATA)
  localStorage.removeItem(STORAGE_KEYS.DEVICE_UID)
  localStorage.removeItem(STORAGE_KEYS.KEYBOARD_CONFIG)
  localStorage.removeItem(STORAGE_KEYS.MAXXTIER)
}

// 恢复设备配置从本地存储
const restoreDeviceConfigFromStorage = () => {
    const savedConfig = getKeyboardConfigFromStorage();
    if (savedConfig && !useUserstore.keyboard) {
      if (savedConfig && typeof savedConfig === 'object') {
        useUserstore.keyboard = savedConfig;
      }
    }
    
    const savedMaxtier = getMaxtierFromStorage();
    if (savedMaxtier !== null && !useUserstore.maxtier) {
      if (typeof savedMaxtier === 'number' && savedMaxtier > 0) {
        useUserstore.maxtier = savedMaxtier;
      }
    }
};



// 检测是否处于bootloader模式
const isBootloaderMode = async () => {
  try {
    const devices = await navigator.hid.getDevices();
    const bootloaderDevice = devices.find(device => 
      device.vendorId === 0x1234 && device.productId === 0x5678
    );
    const isBootloader = !!bootloaderDevice;
    isBootloaderModeNow.value = isBootloader; // 更新bootloader模式状态
    return isBootloader;
  } catch (error) {
    isBootloaderModeNow.value = false;
    return false;
  }
};

const checkDeviceConnection = async () => {
  try {
    const devices = await navigator.hid.getDevices();
    if (devices.length === 0) {
      if (!isBootloaderModeNow.value && !noDeviceDialogVisible.value) {
        noDeviceDialogVisible.value = true;
        useUserstore.init = true;
      }
      isDeviceConnected.value = false;
      return false;
    }

    const bootloaderDevice = devices.find(device => 
      device.vendorId === 0x1234 && device.productId === 0x5678
    );
    
    if (bootloaderDevice && !useUserstore.showFirmwareDialog && !isBootloaderModeNow.value) {
      isBootloaderModeNow.value = true;
      useUserstore.hidDevice = bootloaderDevice;
      noDeviceDialogVisible.value = false;
      useUserstore.init = false;
      
      // 停止设备监控
      if (deviceCheckTimer.value) {
        clearInterval(deviceCheckTimer.value);
        deviceCheckTimer.value = null;
      }
      
      // 跳转到设置页面并打开固件更新对话框
      router.push('/seting');
      await new Promise(resolve => setTimeout(resolve, 100));
      useUserstore.showFirmwareDialog = true;
      return true;
    }
    
    // 检测普通设备
    const normalDevice = devices.find(device => {
      if (device.vendorId === 4660) {
        return true;
      }
      if (device.collections && device.collections.length > 0) {
        return device.collections.some(collection => 
          (collection.usagePage === 0xff60 && collection.usage === 0x61) ||
          (collection.usagePage === 0xda10 && collection.usage === 0x18)
        );
      }
      return false;
    });

    const connected = !!(normalDevice || bootloaderDevice);
    const isBootloader = !!bootloaderDevice;
    
    isBootloaderModeNow.value = isBootloader;
    
    if (isDeviceConnected.value !== connected) {
      isDeviceConnected.value = connected;
      
      if (!connected && !isBootloader) {
        noDeviceDialogVisible.value = true;
        useUserstore.hidDevice = null;
        useUserstore.keyboard = null;
        ElMessage.warning('设备已断开连接');
      } else if (connected) {
        deviceStatus.value = '请重新连接';
        noDeviceDialogVisible.value = false;
        
        if (!isBootloader) {
          useUserstore.init = true;
          restoreDeviceConfigFromStorage();
        } else {
          useUserstore.init = false;
        }
      }
    }
    
    return connected;
  } catch (error) {
    // console.error('检测设备连接状态失败:', error);
    return false;
  }
};
const startDeviceMonitoring = () => {
  checkDeviceConnection();
  deviceCheckTimer.value = setInterval(async () => {
    if (isBootloaderModeNow.value) {
      return;
    }
    await checkDeviceConnection();
  }, 500);
};

onMounted(async () => {
  let permittedDevices = [];
  try {
    permittedDevices = await navigator.hid.getDevices();
    if (permittedDevices.length === 0) {
      if (import.meta.env.MODE === 'production') {
        showPermissionGuide.value = true;
        ElMessage.warning('首次使用需要手动连接设备授权，请点击"连接设备"按钮', 5000);
      }
    }
  } catch (error) {
    // console.error('获取已授权设备失败:', error);
  }
  
  restoreDeviceConfigFromStorage();
  await isBootloaderMode();
  const devices = await navigator.hid.getDevices();
  const bootloaderDevice = devices.find(device => 
    device.vendorId === 0x1234 && device.productId === 0x5678
  );
  if (bootloaderDevice) {
    useUserstore.hidDevice = bootloaderDevice;
    isDeviceConnected.value = true;
    noDeviceDialogVisible.value = false;
    useUserstore.init = false;
    isBootloaderModeNow.value = true;
    
    // 停止设备监控
    if (deviceCheckTimer.value) {
      clearInterval(deviceCheckTimer.value);
      deviceCheckTimer.value = null;
    }
    router.push('/seting');
    await new Promise(resolve => setTimeout(resolve, 100));
    useUserstore.showFirmwareDialog = true;
    return;
  }
  if (permittedDevices.length > 0 || import.meta.env.MODE === 'development') {
    checkDevices();
    startDeviceMonitoring();
  } else {
    noDeviceDialogVisible.value = true;
    useUserstore.init = true;
  }
  
  const init = localStorage.getItem('bootloader');
  const initDevice = devices.find(device => {
    return (
      (device.collections?.some(collection => 
        collection.usagePage === 0xff60 && collection.usage === 0x61
      )) ||
      (device.collections?.some(collection => 
        collection.usagePage === 0xda10 && collection.usage === 0x18
      ))
    );
  });
  
  if(initDevice){
    isDeviceConnected.value = true;
    return;
  }
  
  if(init == 1){
    const bootloaderDeviceFromStorage = devices.find(device => 
      device.vendorId === 0x1234 && device.productId === 0x5678
    );
    if (bootloaderDeviceFromStorage && !bootloaderDevice) {
      useUserstore.hidDevice = bootloaderDeviceFromStorage;
      isDeviceConnected.value = true;
      noDeviceDialogVisible.value = false;
      useUserstore.init = false;
      router.push('/seting');
      useUserstore.showFirmwareDialog = true;
    }
  } else {
    // 检查是否处于bootloader模式
    const isBootloader = await isBootloaderMode();
    if(!noDeviceDialogVisible.value && !isBootloader && permittedDevices.length === 0){
      initbootloader.value = true;
    }
  }
});

onUnmounted(() => {
  if (scanTimer.value) {
    clearInterval(scanTimer.value);
  }
  if (deviceCheckTimer.value) {
    clearInterval(deviceCheckTimer.value);
  }
});

const checkDevices = async () => {
    try {
      const connected = await checkDeviceConnection();
      const isBootloader = await isBootloaderMode();
      
      if (!connected && !isBootloader) {
        noDeviceDialogVisible.value = true;
      } else {
        noDeviceDialogVisible.value = false;
        deviceStatus.value = '请重新连接';
        if (!isBootloader) {
          useUserstore.init = true;
        } else {
          useUserstore.init = false;
        }
      }
    } catch (error) {
      ElMessage.error("设备检查失败，请刷新页面重试");
    }
};

const setinitbootloader = async () => {
  try {
    const devices = await navigator.hid.requestDevice({
      filters: [{ vendorId: 0x1234, productId: 0x5678 }]
    });
    
    if (devices && devices[0]) {
      localStorage.setItem('bootloader', '1');
      isDeviceConnected.value = true;
      useUserstore.init = false;
      noDeviceDialogVisible.value = false;
      isBootloaderModeNow.value = true;
      if (deviceCheckTimer.value) {
        clearInterval(deviceCheckTimer.value);
        deviceCheckTimer.value = null;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
      
      router.push('/seting');
      useUserstore.showFirmwareDialog = true;
      initbootloader.value = false;
    }
  } catch (error) {
    // console.error('请求 bootloader 设备失败:', error);
    // ElMessage.error('连接 bootloader 设备失败');
  }
};

// 设备连接函数
const connectDevice = async () => {
  try {
    isConnected.value = true;
    deviceStatus.value = "正在请求设备..."
    
    // 请求设备授权
    const devices = await navigator.hid.requestDevice({
      filters: [
        { usagePage: 0xff60, usage: 0x61 },
        { usagePage: 0xda10, usage: 0x18 },
        { vendorId: 0x1234, productId: 0x5678 }
      ]
    })
     
    if (devices.length === 0) {
      deviceStatus.value = "未选择任何设备"
      // ElMessage.warning('未选择任何设备，请重试'); 
      return
    }
    
    useUserstore.hidDevice = devices[0]
    useUserstore.name = useUserstore.hidDevice.productName;
    deviceStatus.value = `正在连接设备: ${useUserstore.hidDevice.productName}...`
    
    if(!useUserstore.hidDevice.opened){
        await useUserstore.hidDevice.open()
    }
    
    deviceStatus.value = `已连接设备: ${useUserstore.hidDevice.productName}`
    
    // 设置 inputreport 监听
    useUserstore.hidDevice.addEventListener("inputreport", event => {
        const data = new Uint8Array(event.data.buffer)
        logReceivedData(data)
    })
    
    await sleep1Seconds();
    
    // 发送初始化命令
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
    await sleep1Seconds();
    await fetchConfig();
    
    if (useUserstore.keyboard) {
         saveKeyboardConfigToStorage(useUserstore.keyboard)
         if (useUserstore.maxtier !== undefined) {
           saveMaxtierToStorage(useUserstore.maxtier)
         }
         
         ElMessage.success('设备连接成功');
         useUserstore.init = false;
         useUserstore.isConnecting = false;
         isDeviceConnected.value = true;
         noDeviceDialogVisible.value = false;
         isBootloaderModeNow.value = false;
         
         // 连接成功后重新启动设备监控
         if (deviceCheckTimer.value) {
           clearInterval(deviceCheckTimer.value);
         }
         startDeviceMonitoring();
    } else {
        throw new Error("键盘配置数据获取失败");
    }
    
    await sleep1Seconds();
    await fetchExtraPages();
  } catch (error) {
    // ElMessage.error(`连接失败: ${error.message || "未知错误"}`);
  } finally {
    isConnected.value = false;
  }
};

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
          properties[0] = 0x03;
        }
        const payloadArray = Array.from(payload);
        const result = await JosnGet(payloadArray);
        useUserstore.keyboard = result.data
        // 保存配置到本地存储
        saveKeyboardConfigToStorage(result.data)
      } catch (e) {
        configData.value = { error: "解析JSON失败", raw: Array.from(payload) }
        // ElMessage.warning("配置获取成功但解析失败")
      }
    }
  } catch (error) {
    // ElMessage.error(`获取配置失败: ${error.message}`)
    deviceStatus.value = `获取配置失败: ${error.message}`
  }
}

const logReceivedData = (data) => {
  const hexString = Array.from(data)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join(' ')
  const newLog = `${new Date().toLocaleTimeString()}: ${hexString}\n${receivedData.value}`
  receivedData.value = newLog.slice(0, 500)
}

const fetchExtraPages = async () => {
  try {
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x31;
    command[2] = 0x00;
    await useUserstore.hidDevice.sendReport(0x0, command);
    await waitForResponse(1000);
    useUserstore.windows = await waitForResponse(1000);
  } catch (error) {
  }
};

// 等待设备响应（增强版）
const waitForResponse = async (timeout = 2000) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (useUserstore.hidDevice) {
        useUserstore.hidDevice.removeEventListener('inputreport', handler);
      }
      resolve(null); // 超时返回 null
    }, timeout);

    const handler = (event) => {
      clearTimeout(timer);
      if (useUserstore.hidDevice) {
        useUserstore.hidDevice.removeEventListener('inputreport', handler);
      }
      const data = new Uint8Array(event.data.buffer);
      resolve(data);
    };
    
    if (useUserstore.hidDevice) {
      useUserstore.hidDevice.addEventListener('inputreport', handler);
    } else {
      clearTimeout(timer);
      resolve(null);
    }
  });
};


const sendSpecificCommand = async () => {
    const command = new Uint8Array(32);
    command[0] = 0x11; 
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForSpecificResponse(1000);
    if (response && response.length >= 2 && response[0] === 0x11) {
      useUserstore.maxtier = response[1];
      // 保存maxtier到本地存储
      saveMaxtierToStorage(response[1]);
    }
};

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

<style scoped lang="less">
.common-layout{
    height: 100%;
    width: 100%;
}
.main{
    border-top: 3px solid #fdfdfd;
    margin-top: 20px;
    width: 100%;
    background-color: #121212;
}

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

.dialog-container {
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4e7ed 100%);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.dialog-header {
  background: linear-gradient(to right, #4b6cb7, #182848);
  color: white;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  
  i {
    font-size: 28px;
  }
  
  h2 {
    font-weight: 600;
    font-size: 22px;
  }
}

.dialog-content {
  padding: 30px;
  text-align: center;
}

.status-container {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-bottom: 30px;
}

.status-icon {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(to bottom right, #ff416c, #ff4b2b);
  display: flex;
  align-items: center;
  justify-content: center;
  
  i {
    font-size: 28px;
    color: white;
  }
}

.status-text {
  text-align: left;
  
  h3 {
    font-size: 18px;
    font-weight: 600;
    margin-bottom: 5px;
    color: #333;
  }
  
  p {
    color: #666;
    font-size: 14px;
  }
}

.device-graphic {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 40px;
  margin: 30px 0;
  position: relative;
}

.keyboard-icon, .computer-icon {
  width: 80px;
  height: 80px;
  border-radius: 16px;
  background: linear-gradient(to right, #8e9eab, #eef2f3);
  display: flex;
  align-items: center;
  justify-content: center;
  
  i {
    font-size: 40px;
    color: #4b6cb7;
  }
}

.connection-line {
  width: 100px;
  height: 4px;
  background: linear-gradient(to right, #8e9eab, #4b6cb7, #8e9eab);
  position: relative;
  
  &::before {
    content: "";
    position: absolute;
    top: -4px;
    left: 0;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #ff4b2b;
    animation: pulse 1.5s infinite;
  }
}

.scanning-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  margin: 20px 0;
  color: #4b6cb7;
  font-size: 14px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #4b6cb7;
  animation: bounce 1.5s infinite;
}

.scan-text {
  margin-left: 10px;
}

.action-buttons {
  margin: 25px 0;
}

.connect-button {
  min-width: 200px;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 12px;
}

.help-text {
  color: #666;
  font-size: 14px;
  line-height: 1.6;
  
  a {
    color: #4b6cb7;
    text-decoration: none;
    font-weight: 500;
    
    &:hover {
      text-decoration: underline;
    }
  }
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1.1); }
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.foot{
  color: #000;
}
</style>