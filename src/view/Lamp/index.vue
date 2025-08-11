<template>
  <div class="lighting-container">
    <div class="lighting-header">
      <h2><i class="el-icon-light-rain"></i> 键盘灯光设置</h2>
      <el-divider />
      <el-alert type="info" :closable="false">
        自定义您的键盘灯光效果和颜色配置
      </el-alert>
    </div>

    <!-- 灯光模式选择 -->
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

    <!-- 颜色自定义 -->
    <div class="lighting-section" v-if="showColorPicker">
      <el-card class="lighting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-brush"></i>
            <span>颜色设置</span>
          </div>
        </template>

        <div class="color-settings">
          <div class="color-zone" v-for="(zone, index) in colorZones" :key="index">
            <div class="zone-label">{{ zone.label }}</div>
            <el-color-picker
              v-model="zone.color"
              show-alpha
              @change="updateZoneColor(index)"
            />
            <el-slider
              v-model="zone.brightness"
              :min="0"
              :max="100"
              @change="updateZoneBrightness(index)"
            />
          </div>
        </div>
      </el-card>
    </div>

    <!-- 效果参数设置 -->
    <div class="lighting-section" v-if="showEffectParams">
      <el-card class="lighting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-setting"></i>
            <span>效果参数</span>
          </div>
        </template>

        <div class="effect-params">
          <div class="param-item">
            <span class="param-label">速度：</span>
            <el-slider
              v-model="effectSpeed"
              :min="1"
              :max="10"
              :step="1"
              show-stops
              @change="updateEffectSpeed"
            />
          </div>

          <div class="param-item">
            <span class="param-label">方向：</span>
            <el-radio-group v-model="effectDirection" @change="updateEffectDirection">
              <el-radio-button label="left">向左</el-radio-button>
              <el-radio-button label="right">向右</el-radio-button>
              <el-radio-button label="center">中心扩散</el-radio-button>
              <el-radio-button label="random">随机</el-radio-button>
            </el-radio-group>
          </div>

          <div class="param-item" v-if="currentMode === 'reactive'">
            <span class="param-label">触发灵敏度：</span>
            <el-slider
              v-model="reactiveSensitivity"
              :min="1"
              :max="10"
              @change="updateReactiveSensitivity"
            />
          </div>
        </div>
      </el-card>
    </div>

    <!-- 按键自定义 -->
    <div class="lighting-section" v-if="showKeyCustomization">
      <el-card class="lighting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-key"></i>
            <span>按键自定义</span>
          </div>
        </template>

        <div class="key-customization">
          <div class="key-grid">
            <div 
              v-for="key in sampleKeys"
              :key="key.code"
              class="key-item"
              :class="{ 'selected': selectedKey === key.code }"
              @click="selectKey(key.code)"
              :style="{
                backgroundColor: getKeyColor(key.code),
                boxShadow: `0 0 10px ${getKeyColor(key.code)}`
              }"
            >
              {{ key.label }}
            </div>
          </div>

          <div class="key-color-control" v-if="selectedKey">
            <el-color-picker
              v-model="customKeyColors[selectedKey]"
              show-alpha
              @change="updateKeyColor"
            />
            <el-button 
              type="danger" 
              size="small" 
              @click="resetKeyColor"
              style="margin-left: 10px;"
            >
              重置
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 保存/重置 -->
    <div class="lighting-actions">
      <el-button type="primary" @click="saveLightingSettings">
        <i class="el-icon-check"></i> 应用设置
      </el-button>
      <el-button @click="resetLightingSettings">
        <i class="el-icon-refresh-left"></i> 恢复默认
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useKeyboardStore } from '@/stores/keyboardStore'

const keyboard = useKeyboardStore()

// 灯光模式
const lightingModes = [
  { value: 'static', label: '静态', icon: 'el-icon-turn-off' },
  { value: 'breathing', label: '呼吸', icon: 'el-icon-wind-power' },
  { value: 'wave', label: '波浪', icon: 'el-icon-data-line' },
  { value: 'reactive', label: '反应', icon: 'el-icon-lightning' },
  { value: 'rainbow', label: '彩虹', icon: 'el-icon-cloudy' },
  { value: 'ripple', label: '涟漪', icon: 'el-icon-watermelon' },
  { value: 'stars', label: '星空', icon: 'el-icon-star' },
  { value: 'custom', label: '自定义', icon: 'el-icon-edit' }
]

const currentMode = ref('static')
const showColorPicker = computed(() => ['static', 'breathing', 'custom'].includes(currentMode.value))
const showEffectParams = computed(() => !['static', 'custom'].includes(currentMode.value))
const showKeyCustomization = computed(() => currentMode.value === 'custom')

// 颜色分区设置
const colorZones = ref([
  { label: '主键区', color: '#FF0000', brightness: 80 },
  { label: '功能键区', color: '#00FF00', brightness: 60 },
  { label: '数字键区', color: '#0000FF', brightness: 70 },
  { label: '边缘灯带', color: '#FFFFFF', brightness: 50 }
])

// 效果参数
const effectSpeed = ref(5)
const effectDirection = ref('right')
const reactiveSensitivity = ref(7)

// 按键自定义
const sampleKeys = [
  { code: 'KeyQ', label: 'Q' }, { code: 'KeyW', label: 'W' }, { code: 'KeyE', label: 'E' },
  { code: 'KeyA', label: 'A' }, { code: 'KeyS', label: 'S' }, { code: 'KeyD', label: 'D' }
]
const selectedKey = ref(null)
const customKeyColors = ref({})

// 初始化
onMounted(() => {
  loadLightingSettings()
})

// 加载设置
const loadLightingSettings = () => {
  const saved = localStorage.getItem('keyboardLighting')
  if (saved) {
    try {
      const settings = JSON.parse(saved)
      currentMode.value = settings.mode || 'static'
      colorZones.value = settings.zones || colorZones.value
      effectSpeed.value = settings.speed || 5
      effectDirection.value = settings.direction || 'right'
      reactiveSensitivity.value = settings.sensitivity || 7
      customKeyColors.value = settings.customColors || {}
    } catch (e) {
      console.error('加载灯光设置失败', e)
    }
  }
}

// 保存设置
const saveLightingSettings = () => {
  const settings = {
    mode: currentMode.value,
    zones: colorZones.value,
    speed: effectSpeed.value,
    direction: effectDirection.value,
    sensitivity: reactiveSensitivity.value,
    customColors: customKeyColors.value
  }
  
  localStorage.setItem('keyboardLighting', JSON.stringify(settings))
  keyboard.rgbEffects = true
  ElMessage.success('灯光设置已应用')
}

// 重置设置
const resetLightingSettings = () => {
  currentMode.value = 'static'
  colorZones.value = [
    { label: '主键区', color: '#FF0000', brightness: 80 },
    { label: '功能键区', color: '#00FF00', brightness: 60 },
    { label: '数字键区', color: '#0000FF', brightness: 70 },
    { label: '边缘灯带', color: '#FFFFFF', brightness: 50 }
  ]
  effectSpeed.value = 5
  effectDirection.value = 'right'
  reactiveSensitivity.value = 7
  customKeyColors.value = {}
  selectedKey.value = null
  
  ElMessage.success('已恢复默认灯光设置')
}

// 模式预览样式
const getModePreviewStyle = (mode) => {
  const styles = {
    static: { background: 'linear-gradient(135deg, #FF0000, #0000FF)' },
    breathing: { background: 'linear-gradient(135deg, #FF0000, #00FF00, #0000FF)', animation: 'pulse 2s infinite' },
    wave: { background: 'linear-gradient(90deg, #FF0000, #00FF00, #0000FF)' },
    reactive: { background: 'radial-gradient(circle, #FF0000, #000000)' },
    rainbow: { background: 'linear-gradient(90deg, red, orange, yellow, green, blue, indigo, violet)' },
    ripple: { background: 'radial-gradient(circle, #00FFFF, #000000)' },
    stars: { background: 'linear-gradient(to bottom, #000000, #000033)', position: 'relative' },
    custom: { background: 'linear-gradient(135deg, #FF00FF, #FFFF00)' }
  }
  return styles[mode] || {}
}

// 按键颜色
const getKeyColor = (keyCode) => {
  return customKeyColors.value[keyCode] || '#333333'
}

// 选择按键
const selectKey = (keyCode) => {
  selectedKey.value = keyCode
  if (!customKeyColors.value[keyCode]) {
    customKeyColors.value[keyCode] = '#FFFFFF'
  }
}

// 更新按键颜色
const updateKeyColor = () => {
  if (selectedKey.value) {
    // 实际更新键盘灯光
    console.log(`更新按键 ${selectedKey.value} 颜色为 ${customKeyColors.value[selectedKey.value]}`)
  }
}

// 重置按键颜色
const resetKeyColor = () => {
  if (selectedKey.value) {
    delete customKeyColors.value[selectedKey.value]
    selectedKey.value = null
  }
}

// 模式变更
const changeLightingMode = (mode) => {
  currentMode.value = mode
  // 实际切换键盘灯光模式
  console.log('切换灯光模式:', mode)
}

// 更新分区颜色
const updateZoneColor = (index) => {
  console.log(`更新分区 ${colorZones.value[index].label} 颜色为 ${colorZones.value[index].color}`)
}

// 更新分区亮度
const updateZoneBrightness = (index) => {
  console.log(`更新分区 ${colorZones.value[index].label} 亮度为 ${colorZones.value[index].brightness}%`)
}

// 更新效果速度
const updateEffectSpeed = () => {
  console.log('更新效果速度:', effectSpeed.value)
}

// 更新效果方向
const updateEffectDirection = () => {
  console.log('更新效果方向:', effectDirection.value)
}

// 更新反应灵敏度
const updateReactiveSensitivity = () => {
  console.log('更新反应灵敏度:', reactiveSensitivity.value)
}
</script>

<style scoped>
.lighting-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.lighting-header {
  margin-bottom: 20px;
}

.lighting-header h2 {
  display: flex;
  align-items: center;
  color: #303133;
}

.lighting-header i {
  margin-right: 10px;
  font-size: 24px;
}

.lighting-section {
  margin-bottom: 20px;
}

.lighting-card {
  border-radius: 8px;
  transition: all 0.3s;
}

.lighting-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.card-header {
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
}

.mode-name {
  font-size: 14px;
  text-align: center;
}

/* 颜色设置 */
.color-settings {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.color-zone {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.zone-label {
  font-size: 14px;
  color: #606266;
}

/* 按键自定义 */
.key-grid {
  display: grid;
  grid-template-columns: repeat(6, 50px);
  gap: 10px;
  margin-bottom: 20px;
}

.key-item {
  width: 50px;
  height: 50px;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.2s;
  color: white;
  font-weight: bold;
  background-color: #333;
}

.key-item:hover {
  transform: scale(1.1);
}

.key-item.selected {
  transform: scale(1.1);
  box-shadow: 0 0 15px #409EFF;
}

.key-color-control {
  display: flex;
  align-items: center;
}

/* 效果参数 */
.effect-params {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.param-item {
  display: flex;
  align-items: center;
}

.param-label {
  min-width: 100px;
  color: #606266;
}

/* 操作按钮 */
.lighting-actions {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 30px;
}

/* 动画效果 */
@keyframes pulse {
  0% { opacity: 0.5; }
  50% { opacity: 1; }
  100% { opacity: 0.5; }
}

@media (max-width: 768px) {
  .lighting-mode-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  }
  
  .color-settings {
    grid-template-columns: 1fr;
  }
  
  .key-grid {
    grid-template-columns: repeat(3, 50px);
  }
}
</style>