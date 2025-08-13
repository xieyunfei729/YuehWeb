<template>
  <div class="keyboard-tester" tabindex="0">
    <p>点击键盘按键进行测试</p>
    
    <div class="keyboard-container">
      <div v-for="(row, rowIndex) in keyboardLayout" :key="rowIndex" class="keyboard-row">
        <div 
          v-for="(key, keyIndex) in row" 
          :key="`${rowIndex}-${keyIndex}`"
          :class="['key', { active: pressedKeys.has(key.code) }]"
          @mousedown="key.type === 'key' && simulateKeyPress(key.code)"
          :style="{
            width: key.width + 'px',
            height: key.height + 'px',
            'background-color': key.color,
            'margin-right': keyIndex === row.length - 1 ? '0' : '4px'
          }"
        >
          <!-- 显示键位信息 -->
          <div v-if="key.type === 'key'" class="key-label">{{ key.matrix[0] }},{{ key.matrix[1] }}</div>
        </div>
      </div>
    </div>
    
    <div class="status">
      <div class="status-item">
        <span>按键状态</span>
        <span class="value">{{ pressedKeys.size }}</span>
      </div>
      <div class="status-item">
        <span>按键次数</span>
        <span class="value">{{ keyPressCount }}</span>
      </div>
      <button class="reset-btn" @click="resetCounters">重置</button>
      <div class="status-item apm">
        <span>APM</span>
        <span class="value">{{ apm }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useKeyboardStore } from '@/stores/keyboardStore'
const keyboard = useKeyboardStore()

// 键盘布局数据
const keyboardData = keyboard.keyboardplay;

const baseKeyWidth = 44;
const baseKeyHeight = 44;
const pressedKeys = ref(new Set());
const keyPressCount = ref(0);
const apm = ref(0);
const keyPressTimes = ref([]);
const keyboardLayout = ref([]);

// 计算每行最大宽度
const maxRowWidth = computed(() => {
  let max = 0;
  keyboardLayout.value.forEach(row => {
    const rowWidth = row.reduce((sum, key) => sum + key.width + 4, 0);
    if (rowWidth > max) max = rowWidth;
  });
  return max + 15;
});

// 生成键盘布局
const generateKeyboardLayout = () => {
  const layout = [];
  
  keyboardData.layouts?.keymap.forEach((row, rowIndex) => {
    const newRow = [];
    let currentWidth = baseKeyWidth; // 默认键宽度
    
    row.forEach(item => {
      if (typeof item === 'string') {
        // 普通键位
        const matrix = item.split(',').map(Number);
        newRow.push({
          type: 'key',
          code: `key-${matrix[0]}-${matrix[1]}`,
          matrix: matrix,
          width: currentWidth,
          height: baseKeyHeight,
          color: '#444'
        });
        // 重置为默认宽度
        currentWidth = baseKeyWidth;
      } else if (item.w) {
        // 设置下一个键的宽度
        currentWidth = item.w * baseKeyWidth;
      }
    });
    
    layout.push(newRow);
  });
  
  keyboardLayout.value = layout;
};

// 模拟按键按下
const simulateKeyPress = (keyCode) => {
  if (!pressedKeys.value.has(keyCode)) {
    pressedKeys.value.add(keyCode);
    keyPressCount.value += 1;
    updateAPM();
    
    // 200ms后释放按键
    setTimeout(() => {
      pressedKeys.value.delete(keyCode);
    }, 200);
  }
};

// 更新APM
const updateAPM = () => {
  const now = Date.now();
  keyPressTimes.value.push(now);
  
  // 保留最近60秒的记录
  keyPressTimes.value = keyPressTimes.value.filter(time => now - time <= 60000);
  
  // 计算APM
  if (keyPressTimes.value.length > 0) {
    const timeDiff = now - keyPressTimes.value[0];
    apm.value = Math.round((keyPressTimes.value.length * 60000) / Math.max(1, timeDiff));
  } else {
    apm.value = 0;
  }
};

// 重置计数器
const resetCounters = () => {
  keyPressCount.value = 0;
  pressedKeys.value.clear();
  keyPressTimes.value = [];
  apm.value = 0;
};

// 初始化键盘布局
onMounted(() => {
  generateKeyboardLayout();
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
  gap: 8px;
  margin-bottom: 20px;
  align-items: center;
}

.keyboard-row {
  display: flex;
  justify-content: center;
  width: v-bind('maxRowWidth + "px"');
}

.key {
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #444;
  border-radius: 6px;
  box-shadow: 0 3px 0 #222;
  transition: all 0.1s;
  user-select: none;
  font-size: 12px;
  text-align: center;
  color: white;
  overflow: hidden;
}

.key.active {
  background-color: #73c1f1;
  transform: translateY(2px);
  box-shadow: 0 1px 0 #222;
}

.key-label {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  padding: 2px 4px;
  font-size: 10px;
}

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
  width: 100%;
}

.status-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 100px;
}

.value {
  font-size: 24px;
  font-weight: bold;
  color: #ff5722;
  margin-top: 5px;
}

.reset-btn {
  padding: 8px 20px;
  background-color: #fff;
  color: #000;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  transition: background-color 0.2s;
}

.reset-btn:hover {
  background-color: #eee;
}

.apm .value {
  color: #4caf50;
}

p {
  text-align: center;
  color: #666;
  margin-bottom: 20px;
}

/* 最后一行特殊处理 */
.keyboard-row:last-child {
  justify-content: space-between;
  padding: 0 10px;
}
</style>