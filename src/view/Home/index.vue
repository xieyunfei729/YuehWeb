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
    
    <div class="status">
      <div class="status-item">
        <span>Active</span>
        <span class="value">{{ pressedKeys.size }}</span>
      </div>
      <div class="status-item">
        <span>Pressed</span>
        <span class="value">{{ keyPressCount }}</span>
      </div>
      <button class="reset-btn" @click="resetCounters">重置</button>
      <div class="status-item apm">
        <span>APM（每分钟平均按键次数）</span>
        <span class="value">{{ apm }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';


const allPressedKeys = ref(new Set()); // 所有按过的键
const pressedKeys = ref(new Set());
const lastPressedKey = ref('无');
const keyPressCount = ref(0);
const apm = ref(0);
const baseKeyWidth = 44;


// 键盘布局定义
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

// 主键盘区 - 按行分组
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

// 编辑键区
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

// 数字小键盘区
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

// 键盘事件处理
const handleKeyDown = (event) => {
  if (!pressedKeys.value.has(event.code)) {
    pressedKeys.value.add(event.code);
    allPressedKeys.value.add(event.code);
    keyPressCount.value += 1;
    updateAPM();
    event.preventDefault();
  }
};

// 处理键盘释放事件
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

// 更新APM(每分钟操作次数)
const keyPressTimes = ref([]);
const apmHistory = ref([]);
const apmTimer = ref(null);
// 更新APM
const updateAPM = () => {
  const now = Date.now();
  keyPressTimes.value.push(now);
  
  // 保留最近60秒的记录
  keyPressTimes.value = keyPressTimes.value.filter(time => now - time <= 60000);
  
  // 计算APM（每分钟平均按键次数）
  apm.value = Math.round(keyPressTimes.value.length * (60000 / Math.max(1, now - keyPressTimes.value[0] || 1)));
  
  // 记录APM历史（用于图表显示，可选）
  if (apmHistory.value.length > 60) {
    apmHistory.value.shift();
  }
  apmHistory.value.push(apm.value);
};

// 获取按键状态
const getKeyState = (code) => {
  if (pressedKeys.value.has(code)) return 'active';
  if (allPressedKeys.value.has(code)) return 'pressed';
  return 'never';
};

// 重置计数器
const resetCounters = () => {
  keyPressCount.value = 0;
  pressedKeys.value.clear();
  allPressedKeys.value.clear();
  keyPressTimes.value = [];
  apm.value = 0;
};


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

.key-spacer {
  display: inline-block;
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

/* 状态显示 */
.status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-top: 20px;
  padding: 15px;
  background-color: #333;
  border-radius: 5px;
  color: white;
  height: 25vh;
  width: 100%;
}

.status-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.value {
  font-size: 24px;
  font-weight: bold;
  color: #ff5722;
}

.reset-btn {
  padding: 8px 20px;
  background-color: #ffF;
  color: #000;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
}

.apm .value {
  color: #4caf50;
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
</style>