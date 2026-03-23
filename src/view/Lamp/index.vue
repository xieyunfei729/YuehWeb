<template>
  <div class="lighting-container">
    <div class="lighting-section">
      <el-card class="lighting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-picture-outline"></i>
            <span>灯光模式</span>
          </div>
        </template>

        <div class="lighting-mode-grid">
          <div 
            v-for="mode in lightingModes" 
            :key="mode.value"
            class="mode-item"
            :class="{ 'active': currentMode === mode.value }"
            :data-mode="mode.value"
            @click="changeLightingMode(mode.value)"
          >
            <div class="mode-preview" :style="getModePreviewStyle(mode.value)">
              <i :class="mode.icon" class="mode-icon"></i>
            </div>
            <div class="mode-name">{{ mode.label }}</div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 灯光设置 -->
    <div class="lighting-section">
      <el-card class="lighting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-setting"></i>
            <span>灯光设置</span>
          </div>
        </template>

        <div class="lighting-settings">
          <!-- 颜色设置 -->
          <div class="setting-item">
            <div class="setting-label">
              <i class="el-icon-brush"></i>
              <span>颜色</span>
            </div>
            <el-color-picker 
              v-model="globalColor" 
              @change="handleColorChange"
              popper-class="color-picker-popper"
            />
          </div>
          
          <!-- 亮度设置 -->
          <div class="setting-item">
            <div class="setting-label">
              <i class="el-icon-sunny"></i>
              <span>亮度</span>
              <span class="value-label">{{ globalBrightness }}%</span>
            </div>
            <el-slider 
              v-model="globalBrightness" 
              :min="0" 
              :max="100" 
              @input="updateLightingSettings"
              class="setting-slider"
            />
          </div>
          
          <!-- 速度设置 - 修改为1-100范围 -->
          <div class="setting-item">
            <div class="setting-label">
              <i class="el-icon-time"></i>
              <span>速度</span>
              <span class="value-label">{{ effectSpeed }}</span>
            </div>
            <el-slider 
              v-model="effectSpeed" 
              :min="1" 
              :max="100" 
              :step="1" 
              @input="updateLightingSettings"
              class="setting-slider"
            />
          </div>
        </div>
        <div class="lighting-actions">
          <el-button 
            type="primary" 
            @click="saveAndApplySettings"
            :loading="isSaving"
            class="save-button"
          >
            <i class="el-icon-check"></i>
            <span>保存并应用</span>
          </el-button>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import useUserStore from '@/stores/useUserStore'


const useUserstore = useUserStore()

const lightingModes = [
  { value: 'off', label: '关闭灯光', icon: 'el-icon-switch-button', data: 0x0000 },
  { value: 'static', label: '单色静态', icon: 'el-icon-turn-off', data: 0x0002 },
  { value: 'gradient', label: '纵向彩色渐变', icon: 'el-icon-data-analysis', data: 0x0004 },
  { value: 'breathing1', label: '呼吸模式一', icon: 'el-icon-wind-power', data: 0x0006 },
  { value: 'breathing2', label: '呼吸模式二', icon: 'el-icon-wind-power', data: 0x001A },
  { value: 'rainbow1', label: '色彩条带滚动模式一', icon: 'el-icon-s-data', data: 0x0007 },
  { value: 'rainbow2', label: '色彩条带滚动模式二', icon: 'el-icon-s-data', data: 0x0009 },
  { value: 'colorcycle', label: '色彩循环', icon: 'el-icon-refresh', data: 0x000D },
  { value: 'marquee1', label: '跑马灯模式一', icon: 'el-icon-video-play', data: 0x000E },
  { value: 'marquee2', label: '跑马灯模式二', icon: 'el-icon-video-play', data: 0x000F },
  { value: 'marquee3', label: '跑马灯模式三', icon: 'el-icon-video-play', data: 0x0011 },
  { value: 'spiral', label: '螺旋', icon: 'el-icon-s-marketing', data: 0x0017 },
  { value: 'heatmap', label: '按键热图', icon: 'el-icon-position', data: 0x001D },
  { value: 'raindrop', label: '雨滴', icon: 'el-icon-water-drop', data: 0x001E },
  { value: 'keyripple', label: '按键涟漪', icon: 'el-icon-watermelon', data: 0x0026 },
  { value: 'keysplash', label: '按键色彩飞溅', icon: 'el-icon-picture', data: 0x0028 },
]

// 当前选择的灯光模式
const currentMode = ref('static')

// 灯光设置选项
const globalColor = ref('#FFFFFF')
const globalBrightness = ref(80)
// 速度范围改为1-100
const effectSpeed = ref(50) // 默认值设为50

// 新增：色相和饱和度
const hue = ref(0)        // 0-255
const saturation = ref(255) // 0-255

// RGB版本和最大亮度
const rgbVersion = ref(0)
const maxBrightness = ref(255) // 默认最大值

// 初始化
onMounted(() => {
  loadLightingSettings()
  fetchRGBInfo()
  fetchCurrentSettings()
})

const saveAndApplySettings = async () => {
  try {
    await sendLightingCommand()
    const saveCommand = new Uint8Array(32)
    saveCommand.fill(0)
    saveCommand[0] = 0x09  // 保存命令
    saveCommand[1] = 0x00  // 00
    saveCommand[2] = 0x00  // 00
    await useUserstore.hidDevice.sendReport(0x0, saveCommand)
    ElMessage.success('灯光设置已保存成功')
    
  } catch (error) {
    console.error('保存设置失败:', error)
    ElMessage.error(`保存设置失败: ${error.message}`)
  }
}

// 获取RGB信息
const fetchRGBInfo = async () => {
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    console.log('设备未连接或未打开')
    return
  }
  
  try {
    const command = new Uint8Array(32)
    command.fill(0)
    command[0] = 0x08  // 命令类型
    command[1] = 0x40  // 获取RGB信息命令
    
    console.log('发送获取RGB信息命令:', Array.from(command.slice(0, 8)))
    
    await useUserstore.hidDevice.sendReport(0x0, command)
    const response = await waitForDeviceResponse(1000)
    
    if (response && response.length >= 8) {
      console.log('收到RGB信息响应:', Array.from(response))
      
      // 根据您的返回数据格式解析
      // 返回数据: [8, 64, 1, 0, 200, ...]
      // 索引:     [0] [1] [2] [3] [4]
      
      // 方式1: 如果rgb_version从第2字节开始
      rgbVersion.value = (response[3] << 8) | response[2]  // 注意这里的索引可能不对
      maxBrightness.value = response[4] || 255
      
      console.log('解析结果 - RGB版本:', rgbVersion.value, '最大亮度:', maxBrightness.value)
      
      // 方式2: 如果实际数据从第2字节开始（看返回数据）
      // rgbVersion.value = (response[3] << 8) | response[2]  // 第2-3字节
      // maxBrightness.value = response[4]  // 第4字节
    } else {
      console.warn('RGB信息响应长度不足:', response?.length)
    }
  } catch (error) {
    console.error('获取RGB信息失败:', error)
    ElMessage.error(`获取RGB信息失败: ${error.message}`)
  }
}

// 获取当前灯光设置
const fetchCurrentSettings = async () => {
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    console.log('设备未连接或未打开')
    return
  }
  
  try {
    const command = new Uint8Array(32)
    command.fill(0)
    command[0] = 0x08  // 命令类型
    command[1] = 0x41  // 获取当前设置命令
    await useUserstore.hidDevice.sendReport(0x0, command)
    const response = await waitForDeviceResponse(1000)
    
    if (response && response.length >= 12) {
      const modeLow = response[2]
      const modeHigh = response[3]
      const currentModeValue = (modeHigh << 8) | modeLow
      const matchedMode = lightingModes.find(m => m.data === currentModeValue)
      if (matchedMode) {
        currentMode.value = matchedMode.value
      } else {
        // 如果没找到，尝试反向查找（可能字节顺序问题）
        const reversedModeValue = (modeLow << 8) | modeHigh
        const reversedMatchedMode = lightingModes.find(m => m.data === reversedModeValue)
        if (reversedMatchedMode) {
          currentMode.value = reversedMatchedMode.value
        }
      }
      
      const rawSpeed = response[4] || 0
      effectSpeed.value = Math.round((rawSpeed / 255) * 99) + 1
      hue.value = response[5] || 0
      saturation.value = response[6] || 255
      const rawBrightness = response[7] || 0
      globalBrightness.value = Math.round((rawBrightness / 255) * 100) || 80
      updateColorPicker()
      
    } else {
      console.warn('设置响应长度不足:', response?.length)
    }
  } catch (error) {
    console.error('获取当前设置失败:', error)
    ElMessage.error(`获取当前设置失败: ${error.message}`)
  }
}

const updateColorPicker = () => {
  globalColor.value = hsvToHex(
    (hue.value / 255) * 360, 
    (saturation.value / 255) * 100, 
    100
  )
}

// 颜色选择器变化时更新色相和饱和度
const handleColorChange = (color) => {
  const rgb = hexToRgb(color)
  if (rgb) {
    const hsv = rgbToHsv255(rgb.r, rgb.g, rgb.b);
    hue.value = hsv.h;
    saturation.value = hsv.s;
    updateLightingSettings()
  }
}

// 等待设备响应
const waitForDeviceResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('设备响应超时'))
      useUserstore.hidDevice.removeEventListener('inputreport', handler)
    }, timeout)

    const handler = (event) => {
      clearTimeout(timer)
      useUserstore.hidDevice.removeEventListener('inputreport', handler)
      resolve(new Uint8Array(event.data.buffer))
    }

    useUserstore.hidDevice.addEventListener('inputreport', handler)
  })
}

// 加载设置
const loadLightingSettings = () => {
  const saved = localStorage.getItem('keyboardLighting')
  if (saved) {
    try {
      const settings = JSON.parse(saved)
      currentMode.value = settings.mode || 'static'
      globalColor.value = settings.color || '#FFFFFF'
      globalBrightness.value = settings.brightness || 80
      effectSpeed.value = settings.speed || 50 // 默认值设为50
    } catch (e) {
      console.error('加载灯光设置失败', e)
    }
  }
}

// 更新设置（实时）并发送到设备
const updateLightingSettings = async () => {
  const settings = {
    mode: currentMode.value,
    color: globalColor.value,
    brightness: globalBrightness.value,
    speed: effectSpeed.value,
    hue: hue.value,
    saturation: saturation.value
  }
  localStorage.setItem('keyboardLighting', JSON.stringify(settings))
  await sendLightingCommand()
}

// 发送灯光控制命令
const sendLightingCommand = async () => {
  return new Promise(async (resolve, reject) => {
    try {
      const command = new Uint8Array(32)
      command.fill(0)
      command[0] = 0x07
      command[1] = 0x41
      const currentModeData = lightingModes.find(m => m.value === currentMode.value)?.data || 0
      command[2] = currentModeData & 0xFF         // 模式低字节
      command[3] = (currentModeData >> 8) & 0xFF   // 模式高字节
      command[4] = Math.round((effectSpeed.value - 1) * (255 / 99))
      command[5] = hue.value       // 色相 (0-255)
      command[6] = saturation.value // 饱和度 (0-255)
      command[7] = Math.round((globalBrightness.value / 100) * 255)
      for (let i = 8; i < 32; i++) {
        command[i] = 0x00
      }
      await useUserstore.hidDevice.sendReport(0x0, command)
      resolve()
    } catch (error) {
      reject(error)
    }
  })
}

// 模式变更
const changeLightingMode = async (mode) => {
  currentMode.value = mode
  if (mode !== 'off' && mode !== 'static') {
    const redColor = '#FF0000'
    globalColor.value = redColor
    const rgb = hexToRgb(redColor)
    if (rgb) {
      const hsv = rgbToHsv255(rgb.r, rgb.g, rgb.b)
      hue.value = hsv.h
      saturation.value = hsv.s
    }
    effectSpeed.value = 60
    await updateLightingSettings()
  } else {
    await updateLightingSettings()
  }
}

const rgbToHsv255 = (r, g, b) => {
  r /= 255;
  g /= 255;
  b /= 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  
  let h = 0;
  let s = 0;
  const v = max * 255; // 值在0-255范围
  
  if (delta !== 0) {
    s = delta / max;
    
    if (max === r) {
      h = (g - b) / delta;
    } else if (max === g) {
      h = 2 + (b - r) / delta;
    } else {
      h = 4 + (r - g) / delta;
    }
    
    h *= 60;
    if (h < 0) h += 360;
  }
  
  return {
    h: Math.round(h * (255 / 360)), // 映射到0-255范围
    s: Math.round(s * 255),         // 映射到0-255范围
    v: Math.round(v)                 // 已经是0-255范围
  };
}

// 模式预览样式
const getModePreviewStyle = (mode) => {
  const styles = {
    off: { 
      background: '#000000', 
      border: '2px solid #ff4d4f',
      boxShadow: 'inset 0 0 10px rgba(255,77,79,0.3)',
      position: 'relative',
      overflow: 'hidden'
    },
    static: { 
      background: globalColor.value,
      boxShadow: `0 0 15px ${globalColor.value}`
    },
    gradient: { 
      background: 'linear-gradient(135deg, #FF0000 0%, #FF8000 25%, #FFFF00 50%, #00FF00 75%, #0000FF 100%)',
      boxShadow: '0 0 15px rgba(255,0,0,0.5)'
    },
    breathing1: { 
      background: 'linear-gradient(135deg, #888888, #FF0000)',
      boxShadow: '0 0 20px rgba(255,0,0,0.8)',
      animation: 'breathingRed 3s infinite ease-in-out',
      backgroundSize: '200% 200%'
    },
    breathing2: { 
      background: 'linear-gradient(135deg, #888888, #00FFFF)',
      boxShadow: '0 0 20px rgba(0,255,255,0.8)',
      animation: 'breathingCyan 2.5s infinite ease-in-out',
      backgroundSize: '200% 200%'
    },
    rainbow1: { 
      background: 'linear-gradient(90deg, red 0%, orange 16.6%, yellow 33.3%, green 50%, blue 66.6%, indigo 83.3%, violet 100%)',
      boxShadow: '0 0 15px rgba(255,0,255,0.5)'
    },
    rainbow2: { 
      background: 'linear-gradient(90deg, #FF00FF 0%, #00FFFF 50%, #FF00FF 100%)',
      boxShadow: '0 0 15px rgba(255,0,255,0.5)'
    },
    colorcycle: { 
      background: 'conic-gradient(from 0deg, red, yellow, lime, cyan, blue, magenta, red)',
      boxShadow: '0 0 15px rgba(255,255,255,0.5)',
      animation: 'rotation 5s infinite linear' 
    },
    marquee1: { 
      background: 'linear-gradient(90deg, #000000 0%, #FF0000 20%, #000000 40%, #FF0000 60%, #000000 80%, #FF0000 100%)',
      boxShadow: '0 0 15px rgba(255,0,0,0.5)'
    },
    marquee2: { 
      background: 'linear-gradient(90deg, #000000 0%, #00FF00 20%, #000000 40%, #00FF00 60%, #000000 80%, #00FF00 100%)',
      boxShadow: '0 0 15px rgba(0,255,0,0.5)'
    },
    marquee3: { 
      background: 'linear-gradient(90deg, #000000 0%, #FFFFFF 20%, #000000 40%, #FFFFFF 60%, #000000 80%, #FFFFFF 100%)',
      boxShadow: '0 0 15px rgba(255,255,255,0.5)'
    },
    spiral: { 
      background: 'radial-gradient(circle at center, #FF0000 0%, #00FF00 50%, #0000FF 100%)',
      boxShadow: '0 0 15px rgba(0,255,255,0.5)',
      animation: 'spiralPulse 3s infinite alternate'
    },
    heatmap: { 
      background: 'radial-gradient(circle at center, #FF0000 0%, #FF8000 30%, #000000 70%)',
      boxShadow: '0 0 15px rgba(255,0,0,0.5)'
    },
    raindrop: { 
      background: 'linear-gradient(to bottom, #000000 0%, #0000FF 30%, #00FFFF 60%, #FFFFFF 90%)',
      boxShadow: '0 0 15px rgba(0,255,255,0.5)',
      animation: 'raindropFall 2s infinite linear'
    },
    keyripple: { 
      background: 'radial-gradient(circle at center, #00FFFF 0%, rgba(0,255,255,0.5) 50%, rgba(0,0,0,0) 70%)',
      boxShadow: '0 0 15px rgba(0,255,255,0.5)',
      animation: 'ripple 2s infinite'
    },
    keysplash: { 
      background: 'radial-gradient(circle at center, #FF0000 0%, #FFFF00 15%, #00FF00 30%, #00FFFF 45%, #0000FF 60%, #FF00FF 75%, #FF0000 90%)',
      boxShadow: '0 0 15px rgba(255,255,255,0.5)',
      animation: 'colorSplash 5s infinite ease-in-out',
      backgroundSize: '200% 200%'
    },
  }
  
  return styles[mode] || {
    background: globalColor.value,
    boxShadow: `0 0 15px ${globalColor.value}`,
    animation: mode.includes('breathing') ? 'pulse 2s infinite alternate' : 'none'
  }
}

// 工具函数：十六进制颜色转RGB
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null
}

// 工具函数：HSV转十六进制
const hsvToHex = (h, s, v) => {
  // h: 0-255, s: 0-255, v: 0-255
  h = (h / 255) * 360; // 转换为0-360度
  s = s / 255;         // 转换为0-1
  v = v / 255;         // 转换为0-1
  
  let r, g, b;
  const i = Math.floor(h / 60) % 6;
  const f = (h / 60) - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  
  switch (i) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  
  const toHex = (c) => {
    const hex = Math.round(c * 255).toString(16).padStart(2, '0');
    return hex;
  }
  
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
</script>

<style scoped>
.lighting-container {
  margin: 0 auto;
  padding: 10px;
}

.lighting-section {
  margin-bottom: 20px;
}

.lighting-card {
  background-color: #121212;
  border-radius: 8px;
  transition: all 0.3s;
}

.lighting-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.card-header {
  color: #FDFDFD;
  display: flex;
  align-items: center;
  font-weight: bold;
}

.card-header i {
  margin-right: 8px;
  font-size: 18px;
}

/* 灯光模式网格 */
.lighting-mode-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 15px;
}

.mode-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: all 0.3s;
}

.mode-item:hover {
  transform: translateY(-3px);
}

.mode-item.active {
  color: #409EFF;
}

.mode-preview {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 8px;
  border: 2px solid #ebeef5;
  transition: all 0.3s;
}

.mode-item.active .mode-preview {
  border-color: #409EFF;
  box-shadow: 0 0 10px rgba(64, 158, 255, 0.5);
}

.mode-icon {
  font-size: 30px;
  color: white;
  text-shadow: 0 0 3px rgba(0, 0, 0, 0.5);
}

.mode-name {
  color: #FDFDFD;
  font-size: 14px;
  text-align: center;
  height: 32px;
  display: flex;
  align-items: center;
}

/* 灯光设置 */
.lighting-settings {
  display: flex;
  grid-template-columns: 1fr;
  gap: 24px;
  padding: 15px 20px;
}

.setting-item {
  display: grid;
  width: 30%;
  grid-template-columns: 120px 1fr;
  gap: 15px;
  align-items: center;
}

.setting-label {
  display: flex;
  align-items: center;
  font-size: 14px;
  color: #FDFDFD;
}

.setting-label i {
  margin-right: 8px;
  font-size: 18px;
}

.setting-label .value-label {
  margin-left: auto;
  min-width: 45px;
  text-align: right;
}

.setting-slider {
  width: 95%;
}


.lighting-actions {
  display: flex;
  justify-content: center;
  padding: 10px;
  height: 5vh;
  border-top: 1px solid #2a2a2a;
  /* margin-top: 10px; */
}

.save-button {
  min-width: 140px;
  height: 40px;
  font-size: 16px;
  background: linear-gradient(135deg, #409EFF, #67C23A);
  border: none;
  border-radius: 6px;
  transition: all 0.3s ease;
}

.save-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
}

.save-button:active {
  transform: translateY(0);
}

.save-button i {
  margin-right: 8px;
}

/* 动画效果 */
@keyframes pulse {
  0% { opacity: 0.5; }
  50% { opacity: 1; }
  100% { opacity: 0.5; }
}

@keyframes rotation {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .lighting-mode-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  }
  
  .setting-item {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  
  .setting-label {
    justify-content: space-between;
  }
  
  .setting-slider {
    width: 100%;
  }
  
  .lighting-actions {
    flex-direction: column;
    gap: 10px;
  }
}

/* 自定义颜色选择器样式 */
:deep(.color-picker-popper .el-color-dropdown__btns) {
  display: none !important;
}

@keyframes pulse {
  0% { opacity: 0.3; transform: scale(0.95); }
  100% { opacity: 1; transform: scale(1); }
}

@keyframes rotation {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes spiralPulse {
  0% { background-size: 100% 100%; }
  50% { background-size: 150% 150%; }
  100% { background-size: 100% 100%; }
}

@keyframes raindropFall {
  0% { background-position: 0 0; }
  100% { background-position: 0 100px; }
}

@keyframes ripple {
  0% { background-size: 10% 10%; opacity: 1; }
  100% { background-size: 100% 100%; opacity: 0; }
}

@keyframes breathingRed {
  0% { 
    opacity: 0.7;
    box-shadow: 0 0 5px rgba(255,0,0,0.3);
    transform: scale(0.95);
    background-position: 0% 0%;
  }
  50% { 
    opacity: 1;
    box-shadow: 0 0 30px rgba(255,0,0,0.8);
    transform: scale(1.05);
    background-position: 100% 100%;
  }
  100% { 
    opacity: 0.7;
    box-shadow: 0 0 5px rgba(255,0,0,0.3);
    transform: scale(0.95);
    background-position: 0% 0%;
  }
}

@keyframes breathingCyan {
  0% { 
    opacity: 0.6;
    box-shadow: 0 0 5px rgba(0,255,255,0.3);
    transform: scale(0.9);
    background-position: 0% 0%;
  }
  60% { 
    opacity: 1;
    box-shadow: 0 0 35px rgba(0,255,255,0.9);
    transform: scale(1.1);
    background-position: 100% 100%;
  }
  100% { 
    opacity: 0.6;
    box-shadow: 0 0 5px rgba(0,255,255,0.3);
    transform: scale(0.9);
    background-position: 0% 0%;
  }
}
@keyframes colorSplash {
  0% { 
    background-size: 100% 100%;
    opacity: 0.8;
  }
  50% { 
    background-size: 150% 150%;
    opacity: 1;
  }
  100% { 
    background-size: 100% 100%;
    opacity: 0.8;
  }
}

.mode-item[data-mode="off"] .mode-preview::before,
.mode-item[data-mode="off"] .mode-preview::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 70px;
  height: 8px;
  background: #ff4d4f;
  border-radius: 4px;
  box-shadow: 0 0 10px rgba(255, 77, 79, 0.8);
}

.mode-item[data-mode="off"] .mode-preview::before {
  transform: translate(-50%, -50%) rotate(45deg);
}

.mode-item[data-mode="off"] .mode-preview::after {
  transform: translate(-50%, -50%) rotate(-45deg);
}

.mode-item[data-mode="off"] .mode-icon {
  display: none;
}
</style>