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
            <span>按键声音设置</span>
          </div>
        </template>

        <div class="setting-item">
          <el-switch v-model="soundEnabled" active-text="启用按键音" inactive-text="禁用按键音" @change="handleSoundToggle" />
        </div>

        <div class="setting-item" v-if="soundEnabled">
          <span class="label">音量大小：</span>
          <el-slider v-model="volume" :min="0" :max="100" :step="10" show-stops @change="handleVolumeChange" />
        </div>

        <div class="setting-item" v-if="soundEnabled">
          <span class="label">音效类型：</span>
          <el-select v-model="soundType" placeholder="选择音效" @change="handleSoundTypeChange">
            <el-option v-for="item in soundOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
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

// 使用store中的数据
const soundEnabled = computed({
  get: () => keyboard.soundEnabled,
  set: (val) => keyboard.soundEnabled = val
})

const volume = computed({
  get: () => keyboard.volume,
  set: (val) => keyboard.volume = val
})

const soundType = computed({
  get: () => keyboard.soundType,
  set: (val) => keyboard.soundType = val
})



const soundOptions = [
  { value: 'mechanical', label: '机械键盘音效' },
  { value: 'bubble', label: '气泡音效' },
  { value: 'beep', label: '蜂鸣音效' },
  { value: 'custom', label: '自定义音效' }
]

// 设备连接函数
const connectDevice = async () => {
  try {
    isConnected.value = true;
    if (!("hid" in navigator)) {
        ElMessage.error("浏览器不支持 WebHID")
        return
    }

    deviceStatus.value = "正在请求设备..."
    const devices = await navigator.hid.requestDevice({
        filters: [{ usagePage: 65376, usage: 97 }]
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
</style>