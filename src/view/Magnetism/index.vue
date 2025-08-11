<template>
  <div class="keyboard-tester" @keydown="handleKeyDown" @keyup="handleKeyUp" tabindex="0">
    <p>点击此处获取焦点后，按下键盘按键测试</p>
    
    <div class="keyboard-container">
      <!-- 功能键区 -->
      <div class="function-keys">
        <div v-for="key in functionKeys" :key="key.code" 
             :class="['key', 'function-key', { active: pressedKeys.has(key.code) }]"
             @mousedown="simulateKeyPress(key.code)"
             :style="{ width: key.width+7 + 'px' }">
          {{ key.label }}
        </div>
      </div>
      
      <!-- 主键盘区 -->
      <div class="main-keyboard">
        <!-- 第一行 -->
        <div class="keyboard-row">
          <div v-for="key in row1" :key="key.code" 
               :class="['key', { active: pressedKeys.has(key.code) }]"
               @mousedown="simulateKeyPress(key.code)"
               :style="{ width: key.width + 'px' }">
            <span class="main-char">{{ key.mainChar }}</span>
            <span v-if="key.subChar" class="sub-char">{{ key.subChar }}</span>
          </div>
        </div>
        
        <!-- 第二行 -->
        <div class="keyboard-row">
          <div v-for="key in row2" :key="key.code" 
               :class="['key', { active: pressedKeys.has(key.code) }]"
               @mousedown="simulateKeyPress(key.code)"
               :style="{ width: key.width + 'px' }">
            <span class="main-char">{{ key.mainChar }}</span>
            <span v-if="key.subChar" class="sub-char">{{ key.subChar }}</span>
          </div>
        </div>
        
        <!-- 第三行 -->
        <div class="keyboard-row">
          <div v-for="key in row3" :key="key.code" 
               :class="['key', { active: pressedKeys.has(key.code) }]"
               @mousedown="simulateKeyPress(key.code)"
               :style="{ width: key.width+0.3 + 'px' }">
            <span class="main-char">{{ key.mainChar }}</span>
            <span v-if="key.subChar" class="sub-char">{{ key.subChar }}</span>
          </div>
        </div>
        
        <!-- 第四行 -->
        <div class="keyboard-row">
          <div v-for="key in row4" :key="key.code" 
               :class="['key', { active: pressedKeys.has(key.code) }]"
               @mousedown="simulateKeyPress(key.code)"
               :style="{ width: key.width+0.6 + 'px' }">
            <span class="main-char">{{ key.mainChar }}</span>
            <span v-if="key.subChar" class="sub-char">{{ key.subChar }}</span>
          </div>
        </div>
        
        <!-- 第五行 -->
        <div class="keyboard-row">
          <div v-for="key in row5" :key="key.code" 
               :class="['key', { active: pressedKeys.has(key.code) }]"
               @mousedown="simulateKeyPress(key.code)"
               :style="{ width: key.width+2.8 + 'px' }">
            <span class="main-char">{{ key.mainChar }}</span>
          </div>
        </div>
      </div>
      
      <!-- 编辑键区 -->
      <div class="edit-keys">
        <div style="margin-bottom: 20px;" v-for="key in editKeys1" :key="key.code" 
             :class="['key', 'edit-key', { active: pressedKeys.has(key.code) }]"
             @mousedown="simulateKeyPress(key.code)">
          {{ key.label }}
        </div>
        <div v-for="key in editKeys2" :key="key.code" 
             :class="['key', 'edit-key', { active: pressedKeys.has(key.code) }]"
             @mousedown="simulateKeyPress(key.code)">
          {{ key.label }}
        </div>
        <div style="margin-top: 33px; margin-bottom: -30px;" v-for="key in editKeys3" :key="key.code" 
             :class="['key', 'edit-key', { active: pressedKeys.has(key.code) }]"
             :style="{ visibility: key.code ? 'visible' : 'hidden' }"
             @mousedown="simulateKeyPress(key.code)">
          {{ key.label }}
        </div>
      </div>
      
      <!-- 数字小键盘 -->
      <div class="numpad">
        <div v-for="key in numpadKeys" :key="key.code" 
             :class="['key', 'numpad-key', { active: pressedKeys.has(key.code) }]"
             @mousedown="simulateKeyPress(key.code)"
             :style="{
               width: key.width + 'px',
               height: key.height + 'px',
               'grid-row': key.gridRow,
               'grid-column': key.gridCol
             }">
          {{ key.label }}
        </div>
      </div>
    </div>
    
    <div class="status-tabs">
      <div class="tab-buttons">
        <button v-for="tab in tabs" 
                :key="tab.id" 
                :class="{ active: activeTab === tab.id }"
                @click="activeTab = tab.id">
          {{ tab.label }}
        </button>
      </div>
      
      <div class="tab-content">
        <!-- 轴体选项卡 -->
        <div v-if="activeTab === 'switch'" class="switch-tab">
          <h3>轴体设置</h3>
          <div class="switch-settings">
            <div class="switch-type">
              <label>轴体类型:</label>
              <select v-model="switchSettings.type">
                <option value="linear">线性轴</option>
                <option value="tactile">段落轴</option>
                <option value="clicky">有声段落轴</option>
              </select>
            </div>
            
            <div class="switch-param">
              <label>触发压力 (cN):</label>
              <input type="range" min="30" max="80" v-model="switchSettings.actuationForce">
              <span>{{ switchSettings.actuationForce }} cN</span>
            </div>
            
            <div class="switch-param">
              <label>触底压力 (cN):</label>
              <input type="range" min="40" max="100" v-model="switchSettings.bottomOutForce">
              <span>{{ switchSettings.bottomOutForce }} cN</span>
            </div>
            
            <div class="switch-param">
              <label>行程 (mm):</label>
              <input type="range" min="1" max="4" step="0.1" v-model="switchSettings.travelDistance">
              <span>{{ switchSettings.travelDistance }} mm</span>
            </div>
            
            <div class="switch-param">
              <label>预行程 (mm):</label>
              <input type="range" min="0.5" max="2" step="0.1" v-model="switchSettings.pretravel">
              <span>{{ switchSettings.pretravel }} mm</span>
            </div>
            
            <div class="switch-image">
              <div class="switch-visual" :style="{ height: (switchSettings.travelDistance * 20) + 'px' }">
                <div class="switch-slider" 
                     :style="{ 
                       height: (switchSettings.pretravel * 20) + 'px',
                       backgroundColor: switchColor
                     }"></div>
              </div>
              <p>轴体行程可视化</p>
            </div>
          </div>
        </div>
        
        <!-- 按键校准选项卡 -->
        <div v-if="activeTab === 'calibration'" class="calibration-tab">
          <h3>按键校准</h3>
          <div class="calibration-settings">
            <div class="calibration-param">
              <label>全局按下灵敏度 (ms):</label>
              <input type="range" min="1" max="100" v-model="defaultPressSensitivity">
              <span>{{ defaultPressSensitivity }} ms</span>
            </div>
            
            <div class="calibration-param">
              <label>全局抬起灵敏度 (ms):</label>
              <input type="range" min="1" max="100" v-model="defaultReleaseSensitivity">
              <span>{{ defaultReleaseSensitivity }} ms</span>
            </div>
            
            <div class="calibration-param">
              <label>防抖时间 (ms):</label>
              <input type="range" min="0" max="50" v-model="debounceTime">
              <span>{{ debounceTime }} ms</span>
            </div>
            
            <div class="calibration-test">
              <h4>按键响应测试</h4>
              <div class="test-area" ref="testArea" tabindex="0" @keydown="testKeyDown" @keyup="testKeyUp">
                <p>点击此处测试按键响应</p>
                <div class="test-indicator" :class="{ active: testKeyPressed }"></div>
                <div class="test-stats">
                  <p>按下延迟: {{ pressLatency }} ms</p>
                  <p>抬起延迟: {{ releaseLatency }} ms</p>
                  <p>总行程时间: {{ totalTravelTime }} ms</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 性能选项卡 -->
        <div v-if="activeTab === 'performance'" class="performance-tab">
          <h3>性能指标</h3>
          <div class="performance-stats">
            <div class="stat-item">
              <span class="stat-label">APM (每分钟按键次数):</span>
              <span class="stat-value">{{ apm }}</span>
            </div>
            
            <div class="stat-item">
              <span class="stat-label">总按键次数:</span>
              <span class="stat-value">{{ keyPressCount }}</span>
            </div>
            
            <div class="stat-item">
              <span class="stat-label">当前按下按键:</span>
              <span class="stat-value">{{ pressedKeys.size }}</span>
            </div>
            
            <div class="stat-item">
              <span class="stat-label">按键冲突检测:</span>
              <span class="stat-value">{{ rolloverTest }}</span>
            </div>
            
            <div class="stat-chart">
              <h4>APM历史记录</h4>
              <div class="chart-container">
                <div v-for="(value, index) in apmHistory" 
                     :key="index" 
                     class="chart-bar" 
                     :style="{ height: (value / maxApm * 100) + '%' }"
                     :title="'APM: ' + value"></div>
              </div>
            </div>
            
            <button class="reset-btn" @click="resetCounters">重置计数器</button>
          </div>
        </div>
        
        <!-- DKS (Double Key Stroke) 选项卡 -->
        <div v-if="activeTab === 'dks'" class="dks-tab">
          <h3>DKS (Double Key Stroke) 设置</h3>
          <div class="dks-settings">
            <div class="dks-enable">
              <label>
                <input type="checkbox" v-model="dksSettings.enabled"> 启用DKS功能
              </label>
            </div>
            
            <div class="dks-param" v-if="dksSettings.enabled">
              <label>DKS触发时间 (ms):</label>
              <input type="range" min="10" max="500" v-model="dksSettings.triggerTime">
              <span>{{ dksSettings.triggerTime }} ms</span>
            </div>
            
            <div class="dks-param" v-if="dksSettings.enabled">
              <label>DKS响应延迟 (ms):</label>
              <input type="range" min="0" max="100" v-model="dksSettings.responseDelay">
              <span>{{ dksSettings.responseDelay }} ms</span>
            </div>
            
            <div class="dks-test">
              <h4>DKS测试区域</h4>
              <div class="dks-test-area">
                <p>快速双击按键测试DKS功能</p>
                <div class="dks-indicator" :class="{ active: dksActive }">
                  {{ dksActive ? 'DKS已触发' : '等待DKS触发' }}
                </div>
                <div class="dks-stats">
                  <p>最近DKS间隔: {{ lastDksInterval }} ms</p>
                  <p>DKS触发次数: {{ dksTriggerCount }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- SPCD (Simultaneous Press Count Detection) 选项卡 -->
        <div v-if="activeTab === 'spcd'" class="spcd-tab">
          <h3>SPCD (同时按键检测) 设置</h3>
          <div class="spcd-settings">
            <div class="spcd-enable">
              <label>
                <input type="checkbox" v-model="spcdSettings.enabled"> 启用SPCD功能
              </label>
            </div>
            
            <div class="spcd-param" v-if="spcdSettings.enabled">
              <label>最大无冲突按键数:</label>
              <input type="range" min="2" max="20" v-model="spcdSettings.maxKeys">
              <span>{{ spcdSettings.maxKeys }} 键无冲</span>
            </div>
            
            <div class="spcd-test">
              <h4>按键冲突测试</h4>
              <div class="spcd-test-area">
                <p>同时按下多个按键测试无冲功能</p>
                <div class="spcd-indicator">
                  <span v-for="n in spcdSettings.maxKeys" 
                        :key="n" 
                        :class="{ active: pressedKeys.size >= n }">
                    {{ n }}KRO
                  </span>
                </div>
                <div class="spcd-stats">
                  <p>当前按下按键数: {{ pressedKeys.size }}</p>
                  <p>检测到冲突: {{ hasConflict ? '是' : '否' }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';

const allPressedKeys = ref(new Set());
const pressedKeys = ref(new Set());
const keyPressCount = ref(0);
const apm = ref(0);
const baseKeyWidth = 44;

// 键盘布局定义 (与之前相同)
const functionKeys = [
  { code: 'Escape', label: 'Esc', width: baseKeyWidth },
  { code: 'F1', label: 'F1', width: baseKeyWidth },
  { code: 'F2', label: 'F2', width: baseKeyWidth },
  { code: 'F3', label: 'F3', width: baseKeyWidth },
  { code: 'F4', label: 'F4', width: baseKeyWidth },
  { code: 'F5', label: 'F5', width: baseKeyWidth },
  { code: 'F6', label: 'F6', width: baseKeyWidth },
  { code: 'F7', label: 'F7', width: baseKeyWidth },
  { code: 'F8', label: 'F8', width: baseKeyWidth },
  { code: 'F9', label: 'F9', width: baseKeyWidth },
  { code: 'F10', label: 'F10', width: baseKeyWidth },
  { code: 'F11', label: 'F11', width: baseKeyWidth },
  { code: 'F12', label: 'F12', width: baseKeyWidth },
];

const row1 = [
  { code: 'Backquote', mainChar: '`', subChar: '~', width: baseKeyWidth },
  { code: 'Digit1', mainChar: '1', subChar: '!', width: baseKeyWidth },
  { code: 'Digit2', mainChar: '2', subChar: '@', width: baseKeyWidth },
  { code: 'Digit3', mainChar: '3', subChar: '#', width: baseKeyWidth },
  { code: 'Digit4', mainChar: '4', subChar: '$', width: baseKeyWidth },
  { code: 'Digit5', mainChar: '5', subChar: '%', width: baseKeyWidth },
  { code: 'Digit6', mainChar: '6', subChar: '^', width: baseKeyWidth },
  { code: 'Digit7', mainChar: '7', subChar: '&', width: baseKeyWidth },
  { code: 'Digit8', mainChar: '8', subChar: '*', width: baseKeyWidth },
  { code: 'Digit9', mainChar: '9', subChar: '(', width: baseKeyWidth },
  { code: 'Digit0', mainChar: '0', subChar: ')', width: baseKeyWidth },
  { code: 'Minus', mainChar: '-', subChar: '_', width: baseKeyWidth },
  { code: 'Equal', mainChar: '=', subChar: '+', width: baseKeyWidth },
  { code: 'Backspace', mainChar: 'Backspace', width: baseKeyWidth * 2 }
];

const row2 = [
  { code: 'Tab', mainChar: 'Tab', width: baseKeyWidth * 1.5 },
  { code: 'KeyQ', mainChar: 'Q', width: baseKeyWidth },
  { code: 'KeyW', mainChar: 'W', width: baseKeyWidth },
  { code: 'KeyE', mainChar: 'E', width: baseKeyWidth },
  { code: 'KeyR', mainChar: 'R', width: baseKeyWidth },
  { code: 'KeyT', mainChar: 'T', width: baseKeyWidth },
  { code: 'KeyY', mainChar: 'Y', width: baseKeyWidth },
  { code: 'KeyU', mainChar: 'U', width: baseKeyWidth },
  { code: 'KeyI', mainChar: 'I', width: baseKeyWidth },
  { code: 'KeyO', mainChar: 'O', width: baseKeyWidth },
  { code: 'KeyP', mainChar: 'P', width: baseKeyWidth },
  { code: 'BracketLeft', mainChar: '[', subChar: '{', width: baseKeyWidth },
  { code: 'BracketRight', mainChar: ']', subChar: '}', width: baseKeyWidth },
  { code: 'Backslash', mainChar: '\\', subChar: '|', width: baseKeyWidth * 1.5 }
];

const row3 = [
  { code: 'CapsLock', mainChar: 'Caps', width: baseKeyWidth * 1.75 },
  { code: 'KeyA', mainChar: 'A', width: baseKeyWidth },
  { code: 'KeyS', mainChar: 'S', width: baseKeyWidth },
  { code: 'KeyD', mainChar: 'D', width: baseKeyWidth },
  { code: 'KeyF', mainChar: 'F', width: baseKeyWidth },
  { code: 'KeyG', mainChar: 'G', width: baseKeyWidth },
  { code: 'KeyH', mainChar: 'H', width: baseKeyWidth },
  { code: 'KeyJ', mainChar: 'J', width: baseKeyWidth },
  { code: 'KeyK', mainChar: 'K', width: baseKeyWidth },
  { code: 'KeyL', mainChar: 'L', width: baseKeyWidth },
  { code: 'Semicolon', mainChar: ';', subChar: ':', width: baseKeyWidth },
  { code: 'Quote', mainChar: "'", subChar: '"', width: baseKeyWidth },
  { code: 'Enter', mainChar: 'Enter', width: baseKeyWidth * 2.25 }
];

const row4 = [
  { code: 'ShiftLeft', mainChar: 'Shift', width: baseKeyWidth * 2.25 },
  { code: 'KeyZ', mainChar: 'Z', width: baseKeyWidth },
  { code: 'KeyX', mainChar: 'X', width: baseKeyWidth },
  { code: 'KeyC', mainChar: 'C', width: baseKeyWidth },
  { code: 'KeyV', mainChar: 'V', width: baseKeyWidth },
  { code: 'KeyB', mainChar: 'B', width: baseKeyWidth },
  { code: 'KeyN', mainChar: 'N', width: baseKeyWidth },
  { code: 'KeyM', mainChar: 'M', width: baseKeyWidth },
  { code: 'Comma', mainChar: ',', subChar: '<', width: baseKeyWidth },
  { code: 'Period', mainChar: '.', subChar: '>', width: baseKeyWidth },
  { code: 'Slash', mainChar: '/', subChar: '?', width: baseKeyWidth },
  { code: 'ShiftRight', mainChar: 'Shift', width: baseKeyWidth * 2.75 }
];

const row5 = [
  { code: 'ControlLeft', mainChar: 'Ctrl', width: baseKeyWidth * 1.25 },
  { code: 'MetaLeft', mainChar: 'Win', width: baseKeyWidth * 1.25 },
  { code: 'AltLeft', mainChar: 'Alt', width: baseKeyWidth * 1.25 },
  { code: 'Space', mainChar: 'Space', width: baseKeyWidth * 6.25 },
  { code: 'AltRight', mainChar: 'Alt', width: baseKeyWidth * 1.25 },
  { code: 'MetaRight', mainChar: 'Win', width: baseKeyWidth * 1.25 },
  { code: 'ContextMenu', mainChar: 'Menu', width: baseKeyWidth * 1.25 },
  { code: 'ControlRight', mainChar: 'Ctrl', width: baseKeyWidth * 1.25 }
];

const editKeys1 = [
  { code: 'PrintScreen', label: 'PrtSc' },
  { code: 'ScrollLock', label: 'ScrLk' },
  { code: 'Pause', label: 'Pause' },
];

const editKeys2 = [
  { code: 'Insert', label: 'Insert' },
  { code: 'Home', label: 'Home' },
  { code: 'PageUp', label: 'PgUp' },
  { code: 'Delete', label: 'Delete' },
  { code: 'End', label: 'End' },
  { code: 'PageDown', label: 'PgDn' },
];

const editKeys3 = [
  { },
  { code: 'ArrowUp', label: '↑' },
  { },
  { code: 'ArrowLeft', label: '←' },
  { code: 'ArrowDown', label: '↓' },
  { code: 'ArrowRight', label: '→' }
];

const numpadKeys = [
  { code: 'NumLock', label: 'Num\nLock', width: baseKeyWidth, height: baseKeyWidth, gridRow: '1', gridCol: '1' },
  { code: 'NumpadDivide', label: '/', width: baseKeyWidth, height: baseKeyWidth, gridRow: '1', gridCol: '2' },
  { code: 'NumpadMultiply', label: '*', width: baseKeyWidth, height: baseKeyWidth, gridRow: '1', gridCol: '3' },
  { code: 'NumpadSubtract', label: '-', width: baseKeyWidth, height: baseKeyWidth, gridRow: '1', gridCol: '4' },
  
  { code: 'Numpad7', label: '7', width: baseKeyWidth, height: baseKeyWidth, gridRow: '2', gridCol: '1' },
  { code: 'Numpad8', label: '8', width: baseKeyWidth, height: baseKeyWidth, gridRow: '2', gridCol: '2' },
  { code: 'Numpad9', label: '9', width: baseKeyWidth, height: baseKeyWidth, gridRow: '2', gridCol: '3' },
  { code: 'NumpadAdd', label: '+', width: baseKeyWidth, height: baseKeyWidth * 2 + 4, gridRow: '2 / 4', gridCol: '4' },
  
  { code: 'Numpad4', label: '4', width: baseKeyWidth, height: baseKeyWidth, gridRow: '3', gridCol: '1' },
  { code: 'Numpad5', label: '5', width: baseKeyWidth, height: baseKeyWidth, gridRow: '3', gridCol: '2' },
  { code: 'Numpad6', label: '6', width: baseKeyWidth, height: baseKeyWidth, gridRow: '3', gridCol: '3' },
  
  { code: 'Numpad1', label: '1', width: baseKeyWidth, height: baseKeyWidth, gridRow: '4', gridCol: '1' },
  { code: 'Numpad2', label: '2', width: baseKeyWidth, height: baseKeyWidth, gridRow: '4', gridCol: '2' },
  { code: 'Numpad3', label: '3', width: baseKeyWidth, height: baseKeyWidth, gridRow: '4', gridCol: '3' },
  { code: 'NumpadEnter', label: 'Enter', width: baseKeyWidth, height: baseKeyWidth * 2 + 4, gridRow: '4 / 6', gridCol: '4' },
  
  { code: 'Numpad0', label: '0', width: baseKeyWidth * 2 + 4, height: baseKeyWidth, gridRow: '5', gridCol: '1 / 3' },
  { code: 'NumpadDecimal', label: '.', width: baseKeyWidth, height: baseKeyWidth, gridRow: '5', gridCol: '3' }
];

// 选项卡设置
const tabs = [
  { id: 'switch', label: '轴体' },
  { id: 'calibration', label: '按键校准' },
  { id: 'performance', label: '性能' },
  { id: 'dks', label: 'DKS' },
  { id: 'spcd', label: 'SPCD' }
];
const activeTab = ref('performance');

// 按键灵敏度设置
const defaultPressSensitivity = ref(20);
const defaultReleaseSensitivity = ref(30);
const keySettings = ref({});

// 轴体设置
const switchSettings = ref({
  type: 'linear',
  actuationForce: 45,
  bottomOutForce: 60,
  travelDistance: 3.5,
  pretravel: 1.8
});

// 计算轴体颜色
const switchColor = computed(() => {
  switch(switchSettings.value.type) {
    case 'linear': return '#4CAF50';
    case 'tactile': return '#FFC107';
    case 'clicky': return '#2196F3';
    default: return '#9E9E9E';
  }
});

// 按键校准设置
const debounceTime = ref(5);
const testKeyPressed = ref(false);
const pressLatency = ref(0);
const releaseLatency = ref(0);
const totalTravelTime = ref(0);
let pressTime = 0;
let releaseTime = 0;

const testKeyDown = (event) => {
  if (!testKeyPressed.value) {
    testKeyPressed.value = true;
    pressTime = Date.now();
    if (releaseTime > 0) {
      totalTravelTime.value = pressTime - releaseTime;
    }
    event.preventDefault();
  }
};

const testKeyUp = (event) => {
  if (testKeyPressed.value) {
    testKeyPressed.value = false;
    releaseTime = Date.now();
    pressLatency.value = releaseTime - pressTime;
    event.preventDefault();
  }
};

// 性能统计
const keyPressTimes = ref([]);
const apmHistory = ref([]);
const apmTimer = ref(null);
const maxApm = computed(() => Math.max(100, ...apmHistory.value, apm.value));

const updateAPM = () => {
  const now = Date.now();
  keyPressTimes.value.push(now);
  
  // 保留最近60秒的记录
  keyPressTimes.value = keyPressTimes.value.filter(time => now - time <= 60000);
  
  // 计算APM
  apm.value = Math.round(keyPressTimes.value.length * (60000 / Math.max(1, now - keyPressTimes.value[0] || 1)));
  
  // 记录APM历史
  if (apmHistory.value.length > 60) {
    apmHistory.value.shift();
  }
  apmHistory.value.push(apm.value);
};

// DKS (Double Key Stroke) 设置
const dksSettings = ref({
  enabled: true,
  triggerTime: 200,
  responseDelay: 10
});
const dksActive = ref(false);
const lastDksInterval = ref(0);
const dksTriggerCount = ref(0);
let lastKeyPressTime = 0;

// SPCD (Simultaneous Press Count Detection) 设置
const spcdSettings = ref({
  enabled: true,
  maxKeys: 6
});
const hasConflict = computed(() => pressedKeys.value.size > spcdSettings.value.maxKeys);

// 键盘事件处理
const handleKeyDown = (event) => {
  if (!pressedKeys.value.has(event.code)) {
    // DKS检测
    const now = Date.now();
    if (dksSettings.value.enabled && now - lastKeyPressTime < dksSettings.value.triggerTime) {
      lastDksInterval.value = now - lastKeyPressTime;
      dksTriggerCount.value++;
      dksActive.value = true;
      setTimeout(() => dksActive.value = false, 500);
    }
    lastKeyPressTime = now;
    
    pressedKeys.value.add(event.code);
    allPressedKeys.value.add(event.code);
    keyPressCount.value += 1;
    updateAPM();
    event.preventDefault();
  }
};

const handleKeyUp = (event) => {
  pressedKeys.value.delete(event.code);
  event.preventDefault();
};

// 模拟按键点击
const simulateKeyPress = (keyCode) => {
  if (!pressedKeys.value.has(keyCode)) {
    pressedKeys.value.add(keyCode);
    allPressedKeys.value.add(keyCode);
    keyPressCount.value += 1;
    updateAPM();
    
    setTimeout(() => {
      pressedKeys.value.delete(keyCode);
    }, 200);
  }
};

// 重置计数器
const resetCounters = () => {
  keyPressCount.value = 0;
  pressedKeys.value.clear();
  allPressedKeys.value.clear();
  keyPressTimes.value = [];
  apm.value = 0;
  apmHistory.value = [];
  dksTriggerCount.value = 0;
  pressLatency.value = 0;
  releaseLatency.value = 0;
  totalTravelTime.value = 0;
};

// 防抖处理
const debounce = (fn, delay) => {
  let timer = null;
  return function() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, arguments), delay);
  };
};

// 按键冲突检测
const rolloverTest = computed(() => {
  if (pressedKeys.value.size > spcdSettings.value.maxKeys) {
    return `冲突 (${pressedKeys.value.size}/${spcdSettings.value.maxKeys})`;
  }
  return `无冲突 (${pressedKeys.value.size}/${spcdSettings.value.maxKeys})`;
});

// 添加全局事件监听
onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  apmTimer.value = setInterval(updateAPM, 1000);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
  window.removeEventListener('keyup', handleKeyUp);
  clearInterval(apmTimer.value);
});
</script>

<style scoped>
.keyboard-tester {
  font-family: Arial, sans-serif;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  outline: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: #f5f5f5;
  border-radius: 10px;
}

.keyboard-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  position: relative;
}

/* 功能键区 */
.function-keys {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 10px;
  gap: 4px;
}

.function-key {
  background-color: #555;
  color: white;
  height: 40px;
}

/* 主键盘区 */
.main-keyboard {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}

.keyboard-row {
  display: flex;
  gap: 4px;
}

/* 编辑键区 */
.edit-keys {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  width: 180px;
  position: absolute;
  right: 220px;
  margin-bottom: 10px;
}

.edit-key {
  background-color: #666;
  color: white;
  height: 40px;
}

/* 数字小键盘 */
.numpad {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(5, 1fr);
  gap: 4px;
  width: 180px;
  position: absolute;
  right: 0;
  bottom: 0;
  margin-bottom: 10px;
}

.numpad-key {
  background-color: #666;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 通用键样式 */
.key {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #444;
  color: white;
  border-radius: 4px;
  height: 40px;
  box-shadow: 0 3px 0 #222;
  position: relative;
  transition: all 0.1s;
  user-select: none;
  cursor: pointer;
  font-size: 14px;
  text-align: center;
}

.key.active {
  background-color: #73c1f1;
  transform: translateY(2px);
  box-shadow: 0 1px 0 #222;
}

/* 按键灵敏度显示 */
.key-settings {
  position: absolute;
  bottom: 2px;
  width: 100%;
  display: flex;
  justify-content: space-around;
  font-size: 8px;
  opacity: 0.7;
}

.sensitivity {
  white-space: nowrap;
}

/* 字符样式 */
.main-char {
  font-size: 16px;
}

.sub-char {
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 10px;
  color: #ccc;
}

/* 选项卡样式 */
.status-tabs {
  width: 100%;
  margin-top: 20px;
  background-color: #333;
  border-radius: 5px;
  color: white;
  min-height: 25vh;
}

.tab-buttons {
  display: flex;
  border-bottom: 1px solid #555;
}

.tab-buttons button {
  padding: 10px 20px;
  background-color: transparent;
  color: #ccc;
  border: none;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s;
}

.tab-buttons button.active {
  color: white;
  background-color: #555;
  border-bottom: 2px solid #73c1f1;
}

.tab-content {
  padding: 15px;
}

/* 轴体选项卡样式 */
.switch-tab h3 {
  margin-top: 0;
  color: #73c1f1;
}

.switch-settings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.switch-type, .switch-param {
  margin-bottom: 15px;
}

.switch-type label, .switch-param label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.switch-type select, .switch-param input {
  width: 100%;
  max-width: 300px;
}

.switch-param span {
  display: inline-block;
  margin-left: 10px;
  min-width: 60px;
}

.switch-image {
  display: flex;
  flex-direction: column;
  align-items: center;
  grid-row: 1 / 3;
  grid-column: 2;
}

.switch-visual {
  width: 60px;
  background-color: #555;
  border-radius: 5px;
  margin-bottom: 10px;
  position: relative;
}

.switch-slider {
  width: 100%;
  position: absolute;
  bottom: 0;
  border-radius: 5px;
  transition: all 0.3s;
}

/* 按键校准选项卡样式 */
.calibration-tab h3 {
  margin-top: 0;
  color: #73c1f1;
}

.calibration-settings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.calibration-param {
  margin-bottom: 15px;
}

.calibration-param label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.calibration-param input {
  width: 100%;
  max-width: 300px;
}

.calibration-param span {
  display: inline-block;
  margin-left: 10px;
  min-width: 60px;
}

.calibration-test {
  grid-column: 1 / 3;
}

.test-area {
  padding: 15px;
  background-color: #444;
  border-radius: 5px;
  text-align: center;
  outline: none;
}

.test-indicator {
  width: 50px;
  height: 50px;
  margin: 10px auto;
  border-radius: 50%;
  background-color: #555;
  transition: all 0.1s;
}

.test-indicator.active {
  background-color: #4CAF50;
}

.test-stats {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 15px;
}

/* 性能选项卡样式 */
.performance-tab h3 {
  margin-top: 0;
  color: #73c1f1;
}

.performance-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.stat-item {
  margin-bottom: 15px;
}

.stat-label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.stat-value {
  font-size: 18px;
  color: #4CAF50;
}

.stat-chart {
  grid-column: 1 / 3;
}

.chart-container {
  display: flex;
  height: 100px;
  align-items: flex-end;
  gap: 2px;
  margin-top: 10px;
}

.chart-bar {
  flex: 1;
  background-color: #4CAF50;
  min-width: 2px;
  transition: height 0.3s;
}

.reset-btn {
  padding: 8px 20px;
  background-color: #ff5722;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  margin-top: 10px;
}

/* DKS选项卡样式 */
.dks-tab h3 {
  margin-top: 0;
  color: #73c1f1;
}

.dks-settings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.dks-enable, .dks-param {
  margin-bottom: 15px;
}

.dks-enable label, .dks-param label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.dks-param input {
  width: 100%;
  max-width: 300px;
}

.dks-param span {
  display: inline-block;
  margin-left: 10px;
  min-width: 60px;
}

.dks-test {
  grid-column: 1 / 3;
}

.dks-test-area {
  padding: 15px;
  background-color: #444;
  border-radius: 5px;
  text-align: center;
}

.dks-indicator {
  width: 100%;
  padding: 10px;
  margin: 10px 0;
  background-color: #555;
  border-radius: 5px;
  font-weight: bold;
  transition: all 0.3s;
}

.dks-indicator.active {
  background-color: #2196F3;
  color: white;
}

.dks-stats {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 15px;
}

/* SPCD选项卡样式 */
.spcd-tab h3 {
  margin-top: 0;
  color: #73c1f1;
}

.spcd-settings {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.spcd-enable, .spcd-param {
  margin-bottom: 15px;
}

.spcd-enable label, .spcd-param label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
}

.spcd-param input {
  width: 100%;
  max-width: 300px;
}

.spcd-param span {
  display: inline-block;
  margin-left: 10px;
  min-width: 60px;
}

.spcd-test {
  grid-column: 1 / 3;
}

.spcd-test-area {
  padding: 15px;
  background-color: #444;
  border-radius: 5px;
  text-align: center;
}

.spcd-indicator {
  display: flex;
  justify-content: center;
  gap: 5px;
  margin: 15px 0;
  flex-wrap: wrap;
}

.spcd-indicator span {
  padding: 5px 10px;
  background-color: #555;
  border-radius: 3px;
  font-size: 12px;
  transition: all 0.3s;
}

.spcd-indicator span.active {
  background-color: #FF5722;
  color: white;
}

.spcd-stats {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-top: 15px;
}

h2 {
  color: #333;
  text-align: center;
  margin-bottom: 10px;
}

p {
  text-align: center;
  color: #666;
  margin-bottom: 20px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .keyboard-container {
    flex-direction: column;
  }
  
  .edit-keys, .numpad {
    position: relative;
    right: auto;
    margin-top: 10px;
  }
  
  .switch-settings, .calibration-settings, 
  .performance-stats, .dks-settings, 
  .spcd-settings {
    grid-template-columns: 1fr;
  }
  
  .switch-image, .calibration-test, 
  .stat-chart, .dks-test, 
  .spcd-test {
    grid-column: 1;
  }
}
</style>