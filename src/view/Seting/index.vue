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
          <el-switch
            v-model="soundEnabled"
            active-text="启用按键音"
            inactive-text="禁用按键音"
            @change="handleSoundToggle"
          />
        </div>

        <div class="setting-item" v-if="soundEnabled">
          <span class="label">音量大小：</span>
          <el-slider
            v-model="volume"
            :min="0"
            :max="100"
            :step="10"
            show-stops
            @change="handleVolumeChange"
          />
        </div>

        <div class="setting-item" v-if="soundEnabled">
          <span class="label">音效类型：</span>
          <el-select 
            v-model="soundType" 
            placeholder="选择音效"
            @change="handleSoundTypeChange"
          >
            <el-option
              v-for="item in soundOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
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
          <el-tag :type="isConnected ? 'success' : 'danger'">
            {{ isConnected ? '已连接' : '未连接' }}
          </el-tag>
          <span v-if="isConnected" class="device-info">
            {{ deviceInfo }}
          </span>
        </div>

        <div class="setting-item">
          <el-button 
            type="success" 
            @click="connectDevice"
            :disabled="isConnected || isConnecting"
            :loading="isConnecting"
          >
            <i class="el-icon-link"></i> 
            {{ isConnecting ? '连接中...' : '连接设备' }}
          </el-button>
          <el-button 
            type="danger" 
            @click="disconnectDevice"
            :disabled="!isConnected || isConnecting"
          >
            <i class="el-icon-close"></i> 断开连接
          </el-button>
        </div>

        <div class="setting-item">
          <el-checkbox v-model="autoConnect" @change="handleAutoConnectChange">
            启动时自动连接
          </el-checkbox>
          <el-alert 
            v-if="autoConnect && !isConnected"
            title="需要手动连接一次设备才能启用自动连接"
            type="info"
            :closable="false"
            show-icon
            style="margin-top: 10px;"
          />
        </div>
      </el-card>

      <!-- 其他设置卡片 -->
      <el-card class="setting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-more"></i>
            <span>其他设置</span>
          </div>
        </template>

        <div class="setting-item">
          <span class="label">按键响应延迟：</span>
          <el-slider
            v-model="responseDelay"
            :min="0"
            :max="500"
            :step="10"
            show-input
            :formatter="formatDelay"
            @change="handleDelayChange"
          />
        </div>

        <div class="setting-item">
          <el-checkbox v-model="enableMacro" @change="handleMacroToggle">
            启用宏功能
          </el-checkbox>
        </div>

        <div class="setting-item">
          <el-checkbox v-model="rgbEffects" @change="handleRgbToggle">
            RGB灯光效果
          </el-checkbox>
        </div>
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
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useKeyboardStore } from '@/stores/keyboardStore'
import { KeyboardCommands ,CommandGenerator } from '@/utils/keyboardCommands.js'

const keyboard = useKeyboardStore()
const isConnecting = ref(false)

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


const autoConnect = computed({
  get: () => keyboard.autoConnect,
  set: (val) => keyboard.autoConnect = val
})

const responseDelay = computed({
  get: () => keyboard.responseDelay,
  set: (val) => keyboard.responseDelay = val
})

const enableMacro = computed({
  get: () => keyboard.enableMacro,
  set: (val) => keyboard.enableMacro = val
})

const rgbEffects = computed({
  get: () => keyboard.rgbEffects,
  set: (val) => keyboard.rgbEffects = val
})

// 计算属性
// const deviceList = computed(() => keyboard.devices)
const isConnected = computed(() => keyboard.connected)
const isRefreshing = computed(() => keyboard.isRefreshing)
const deviceJson = computed(() => keyboard.deviceJson)
const jsonLoading = computed(() => keyboard.jsonLoading)
const jsonError = computed(() => keyboard.jsonError)
const isSaving = ref(false);

const deviceInfo = computed(() => {
  if (keyboard.currentDevice) {
    return `制造商: ${keyboard.currentDevice.manufacturerName || '未知'} | 产品: ${keyboard.currentDevice.productName || '未知'}`
  }
  return '无设备信息'
})

const soundOptions = [
  { value: 'mechanical', label: '机械键盘音效' },
  { value: 'bubble', label: '气泡音效' },
  { value: 'beep', label: '蜂鸣音效' },
  { value: 'custom', label: '自定义音效' }
]

// 初始化加载设置
onMounted(() => {
  keyboard.loadSettings()
})


const connectDevice = async () => {
  isConnecting.value = true
  try {
      await keyboard.connectDevice()
      if (keyboard.connected) {
      ElMessage.success('设备连接成功')
    }
  } catch (error) {
    ElMessage.error(`连接失败: ${error.message}`)
  } finally {
    isConnecting.value = false
  }
}

const disconnectDevice = async () => {
  await keyboard.disconnectDevice()
  ElMessage.info('设备已断开')
}

// 保存设置
// 保存设置
const saveSettings = async() => {
  isSaving.value = true; // 添加加载状态
  
  try {
    // 确保设备已连接
    if (!keyboard.connected) {
      ElMessage.warning('设备未连接，无法获取设置');
      return;
    }
    
    // 1. 获取设备JSON
    console.log('正在获取设备配置...');
    const jsonData = await keyboard.fetchDeviceJson();
    console.log('获取到的设备JSON:', jsonData);
    
    // 2. 保存设置到本地存储
    keyboard.saveSettings();
    
    // 3. 发送其他设置命令
    await keyboard.sendReport(0, CommandGenerator.rgbSpeed(127));
    await keyboard.sendReport(0, CommandGenerator.rgbZoneColor(1, '#FF0000'));
    
    ElMessage.success('设置已保存');
  } catch (error) {
    console.error('保存设置失败:', error);
    ElMessage.error(`保存失败: ${error.message}`);
  } finally {
    isSaving.value = false;
  }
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

const handleRgbToggle = (val) => {
  console.log(`RGB灯光 ${val ? '启用' : '禁用'}`)
}

const formatDelay = (val) => {
  return `${val}ms`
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
  
  .el-select, .el-slider {
    width: 100%;
    margin-right: 0;
    margin-bottom: 10px;
  }
}
</style>