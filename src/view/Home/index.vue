<template>
  <div class="keyboard-tester" tabindex="0">
    <div class="under">
      <div class="nav">
        <span>层数</span>
        <el-select v-model="tier" placeholder="Select" class="nav_Select">
          <el-option
            v-for="item in maxtier"
            :key="item-1"
            :label="item-1"
            :value="item-1"
          />
        </el-select>        
      </div>
      <div class="keyboard-container">
        <div v-for="(row, rowIndex) in keyboardLayout" :key="rowIndex" class="keyboard-row">
          <div 
            v-for="(key, keyIndex) in row" 
            :key="`${rowIndex}-${keyIndex}`"
            :class="['key', { 
              active: pressedKeys.has(key.code), 
              empty: key.empty,
              selected: selectedKeyboardKey?.matrix.join(',') === key.matrix.join(',') 
            }]"
            @mousedown="key.type === 'key' && toggleKeyboardKey(key)"
            :style="{
              width: key.width + 'px',
              height: key.height + 'px',
              '--row-span': key.isTall ? 2 : 1,
              'background-color': key.color,
              'margin-left': key.marginLeft + 'px',
              'margin-right': keyIndex === row.length - 1 ? '0' : '4px'
            }"
          >
              <div v-if="key.type === 'key'" class="key-label">
              <div class="key-value">{{ (key.values[tier]) }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <div class="status">
      <div class="seleters">
        <div class="radio-group">
          <el-radio-group v-model="currentDisplayLayout" size="small" class="vertical-radio-group">
            <el-radio-button label="main">主键盘</el-radio-button>
            <el-radio-button label="function">功能键</el-radio-button>
          </el-radio-group>
        </div>
      </div>
      <div class="keyboard-display">
        <div v-for="(row, rowIndex) in displayKeyboardLayout" 
            :key="'display-'+rowIndex" 
            class="keyboard-row_under">
          <div 
            v-for="(key, keyIndex) in row" 
            :key="'display-'+rowIndex+'-'+keyIndex"
            :class="['key', { 
              active: pressedKeys.has(key.code), 
              empty: key.type === 'empty',
              tall: key.isTall,
              selectedForRemap: selectedKeyForRemap?.matrix.join(',') === key.matrix.join(',')
            }]"
            @click="toggleKeyForRemap(key)"
            :style="{
              width: key.width + 'px',
              height: key.isTall ? (baseKeyHeight_under * 2.25) + 'px' : baseKeyHeight_under + 'px',
              'margin-left': key.marginLeft + 'px',
            }"
          >
            <div v-if="key.type === 'key'" class="key-label">
              <div class="key-value">{{ key.value }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed } from 'vue';
import useUserStore from '@/stores/useUserStore'
import { ElMessage } from 'element-plus';
import { getKeycodeLabel } from '@/utils/keycodes';
import { getKeycodeName } from '@/utils/keycodes_v6';
import { keyboardLayouts } from '@/utils/keyboard-layouts';

const currentDisplayLayout = ref('main');
const useUserstore = useUserStore();
const baseKeyWidth = 55;
const baseKeyHeight = 55;
const pressedKeys = ref(new Set());
const keyboardLayout = ref([]);
const tier = ref(0);
const maxtier = ref(0); 
const chunkSize = 28;

const displayKeyboardLayout = ref([]);
const baseKeyWidth_under = 43;
const baseKeyHeight_under = 33;

// 两个选择状态
const selectedKeyForRemap = ref(null); // 下面选择的键码
const selectedKeyboardKey = ref(null); // 上面选择的键位置

watch(currentDisplayLayout, () => {
  generateDisplayKeyboardLayout();
});

// 切换显示键盘的键（下面）- 选择/取消选择键码
const toggleKeyForRemap = (key) => {
  if (key.type === 'key') {
    // 如果点击的是已选中的键，则取消选择
    if (selectedKeyForRemap.value && 
        selectedKeyForRemap.value.matrix.join(',') === key.matrix.join(',')) {
      selectedKeyForRemap.value = null;
    } else {
      selectedKeyForRemap.value = key;
      if (selectedKeyboardKey.value) {
        remapKey();
      }
    }
  }
};

const generateDisplayKeyboardLayout = () => {
  const keyboardLayout = currentDisplayLayout.value === 'main' 
    ? keyboardLayouts.mainKeyboard 
    : keyboardLayouts.functionKeyboard;
  
  const layout = [];
  let baseWidth = currentDisplayLayout.value === 'main' 
    ? baseKeyWidth_under 
    : baseKeyWidth_under * 1.2;
  
  let baseHeight = currentDisplayLayout.value === 'main' 
    ? baseKeyHeight_under 
    : baseKeyHeight_under * 1.2;
  
  keyboardLayout.keymap.forEach((row, rowIndex) => {
    const newRow = [];
    let currentMarginLeft = 0;
    let pendingWidth = baseWidth;
    let pendingHeight = baseHeight;
    
    row.forEach(item => {
      if (typeof item === 'string') {
        const [matrix, keycode] = item.split(':');
        const [row, col] = matrix.split(',').map(Number);
        const isTall = pendingHeight > baseHeight;
        let rawValue;
        if (keycode.startsWith('0x')) {
            rawValue = parseInt(keycode, 16);
        } else {
            if (/[a-fA-F]/.test(keycode)) {
                rawValue = parseInt(keycode, 16);
            } else {
                rawValue = parseInt(keycode, 10);
            }
        }
        // 如果解析后是NaN，则设置为0（KC_NO）
        if (isNaN(rawValue)) {
            rawValue = 0;
        }
        
        newRow.push({
          type: 'key',
          code: `display-key-${row}-${col}`,
          matrix: [row, col],
          width: pendingWidth,
          isTall: isTall,
          marginLeft: currentMarginLeft,
          value: getKeycodeDisplayValue(rawValue),
          rawValue: rawValue
        });
        currentMarginLeft = 0;
        pendingWidth = baseWidth;
        pendingHeight = baseHeight;
      } else if (item.x) {
        currentMarginLeft = item.x * baseWidth;
      } else if (item.w) {
        pendingWidth = item.w * baseWidth;
      } else if (item.y) {
        pendingHeight = item.y * baseHeight;
      }
    });
    
    layout.push(newRow);
  });
  
  displayKeyboardLayout.value = layout;
};

// 切换键盘布局的键（上面）- 选择/取消选择位置
const toggleKeyboardKey = (key) => {
  if (key.type === 'key') {
    pressedKeys.value.add(key.code);
    setTimeout(() => {
      pressedKeys.value.delete(key.code);
    }, 200);
    
    // 如果点击的是已选中的键，则取消选择
    if (selectedKeyboardKey.value && 
        selectedKeyboardKey.value.matrix.join(',') === key.matrix.join(',')) {
      selectedKeyboardKey.value = null;
    } else {
      selectedKeyboardKey.value = key;     
      // 如果已经选择了键码，自动发送改键指令
      if (selectedKeyForRemap.value) {
        remapKey();
      }
    }
  }
};

// 执行改键操作
const remapKey = async () => {
  if (!selectedKeyboardKey.value) {
    ElMessage.warning('请在上方键盘布局中选择一个键位');
    return;
  }
  
  if (!selectedKeyForRemap.value) {
    ElMessage.warning('请在下方键盘中选择一个新键值');
    return;
  }
  
  const keycodeValue = selectedKeyForRemap.value.rawValue;
  
  // 创建32字节的命令缓冲区
  const command = new Uint8Array(32);
  command.fill(0); // 用0填充所有字节
  
  // 设置改键命令
  command[0] = 0x05;     // 命令ID
  command[1] = tier.value;  // 层数
  command[2] = selectedKeyboardKey.value.matrix[0]; // 行
  command[3] = selectedKeyboardKey.value.matrix[1]; // 列
  command[4] = (keycodeValue >> 8) & 0xFF; // 键码高字节
  command[5] = keycodeValue & 0xFF;        // 键码低字节
  
  try {
    await useUserstore.hidDevice.sendReport(0x0, command);
    ElMessage.success('改键成功');
    
    // 延迟后刷新键值
    setTimeout(() => {
      fetchKeymapData();
      // 重置选择状态
      selectedKeyForRemap.value = null;
      selectedKeyboardKey.value = null;
    }, 300);
  } catch (error) {
    ElMessage.error(`发送改键指令失败: ${error.message}`);
  }
};

const getKeycodeDisplayValue = (keycode) => {
  try {
    const name = getKeycodeName(keycode);
    return getKeycodeLabel(name) || '?';
  } catch {
    return '?';
  }
};

const maxRowWidth = computed(() => {
  let max = 0;
  keyboardLayout.value.forEach(row => {
    const rowWidth = row.reduce((sum, key) => sum + key.width + (key.marginLeft || 0) + 4, 0);
    if (rowWidth > max) max = rowWidth;
  });
  return max + 15;
});

watch(() => useUserstore.keyboard, (newVal) => {
  if (newVal) {
    generateKeyboardLayout();  
    generateDisplayKeyboardLayout();
    if (useUserstore.keymapData && useUserstore.keymapData.length > 0) {
      updateKeyValues();
    } else {
      fetchKeymapData();
    }
  }
});

onMounted(() => {
  if (useUserstore.keyboard) {
    generateKeyboardLayout();  
    generateDisplayKeyboardLayout();
    if (useUserstore.keymapData && useUserstore.keymapData.length > 0) {
      updateKeyValues();
    } else {
      fetchKeymapData();
    }
  }
});

watch(tier, () => {
  updateKeyValues();
});

// 生成键盘布局
const generateKeyboardLayout = () => {
  const layout = [];
  maxtier.value = useUserstore.maxtier;
  let keyIndex = 0;
  const keyboardData = useUserstore.keyboard;
  
  keyboardData.layouts?.keymap.forEach((row, rowIndex) => {
    const newRow = [];
    let currentWidth = baseKeyWidth;
    let currentHeight = baseKeyHeight;
    let currentMarginLeft = 0;
    
    row.forEach(item => {
      if (typeof item === 'string') {
        const matrix = item.split(',').map(Number);
        const isTall = currentHeight > baseKeyHeight;
        
        newRow.push({
          type: 'key',
          code: `key-${matrix[0]}-${matrix[1]}`,
          matrix: matrix,
          width: currentWidth,
          height: currentHeight,
          isTall: isTall,
          marginLeft: currentMarginLeft,
          color: '#444',
          index: keyIndex++,
          values: []
        });
        
        // 重置为默认值
        currentWidth = baseKeyWidth;
        currentHeight = baseKeyHeight;
        currentMarginLeft = 0;
      } else if (item.x) {
        // 处理左边距
        currentMarginLeft = item.x * baseKeyWidth;
      } else if (item.w) {
        // 处理宽度
        currentWidth = item.w * baseKeyWidth;
      } else if (item.y) {
        // 处理高度
        currentHeight = item.y * baseKeyHeight;
      }
    });
    
    layout.push(newRow);
  });
  
  keyboardLayout.value = layout;
  
  // 如果已有键位数据，直接更新显示
  if (useUserstore.keymapData && useUserstore.keymapData.length > 0) {
    updateKeyValues();
  }
};

const fetchKeymapData = async () => {
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    ElMessage.warning('设备未连接，无法获取键盘映射数据');
    return;
  }
  
  const rows = useUserstore.keyboard.matrix.rows;
  const cols = useUserstore.keyboard.matrix.cols;
  const totalKeyBytes = rows * cols * maxtier.value * 2;
  
  try {
    const keymapData = new Uint8Array(totalKeyBytes);
    let offset = 0;
    
    while (offset < totalKeyBytes) {
      const currentChunkSize = Math.min(chunkSize, totalKeyBytes - offset);
      const command = new Uint8Array(32);
      command[0] = 0x12;
      command[1] = (offset >> 8) & 0xFF;
      command[2] = offset & 0xFF;
      command[3] = currentChunkSize;
      
      await useUserstore.hidDevice.sendReport(0x0, command);
      const response = await waitForDeviceResponse(2000);
      
      if (response && response.length >= 4 && 
          response[0] === 0x12 && 
          response[1] === command[1] && 
          response[2] === command[2] && 
          response[3] === command[3]) {
        
        const dataStart = 4;
        const dataEnd = dataStart + currentChunkSize;
        const responseData = response.slice(dataStart, dataEnd);
        keymapData.set(responseData, offset);
        offset += currentChunkSize;
      }
    }
    
    // 将键位数据存储到 Pinia store
    useUserstore.setKeymapData(keymapData);
    updateKeyValues();
    
  } catch (error) {
    ElMessage.error(`获取键盘映射数据失败: ${error.message}`);
  }
};

const updateKeyValues = () => {
  // 从 store 获取键位数据
  const keymapData = useUserstore.keymapData;
  
  if (!keyboardLayout.value.length || !keymapData || keymapData.length === 0) {
    return;
  }
  
  const rows = useUserstore.keyboard.matrix.rows;
  const cols = useUserstore.keyboard.matrix.cols;
  const totalKeyBytes = rows * cols * maxtier.value * 2;
  
  if (keymapData.length < totalKeyBytes) {
    console.warn('键位数据不完整，无法更新显示');
    return;
  }
  
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key') {
        const rowIndex = key.matrix[0];
        const colIndex = key.matrix[1];
        const keyIndex = rowIndex * cols + colIndex;
        const valueOffset = (tier.value * rows * cols * 2) + (keyIndex * 2);
        
        if (valueOffset + 1 < keymapData.length) {
          const lowByte = keymapData[valueOffset];
          const highByte = keymapData[valueOffset + 1];
          const keyValue = (lowByte << 8) | highByte;
          
          const keyName = getKeycodeName(keyValue);
          const keyLabel = getKeycodeLabel(keyName);
          
          // 更新键位显示值
          if (!key.values) key.values = [];
          key.values[tier.value] = keyLabel;
        }
      }
    });
  });
};

const waitForDeviceResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('设备响应超时'));
      useUserstore.hidDevice.removeEventListener('inputreport', handler);
    }, timeout);

    const handler = (event) => {
      clearTimeout(timer);
      useUserstore.hidDevice.removeEventListener('inputreport', handler);
      resolve(new Uint8Array(event.data.buffer));
    };

    useUserstore.hidDevice.addEventListener('inputreport', handler);
  });
};
</script>

<style scoped>
.keyboard-tester {
  font-family: Arial, sans-serif;
  margin: 0 auto;
  outline: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: #121212;
  /* border-radius: 10px; */
}

.under{
  width: 100%;
  display: flex;
}

.nav {
  margin-top: 15px;
  margin-left: 10px;
  align-items: center;
  margin-bottom: -40px;
  flex-wrap: wrap;
  white-space: nowrap;
  span{
    font-size: 20px;
    font-weight: bolder;
    color: #FDFDFD;
  }
}

.keyboard-container {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 8px;
  align-items: center;
}

.keyboard-row {
  display: flex;
  justify-content: left;
  width: v-bind('maxRowWidth + "px"');
}
.keyboard-row_under {
  display: flex;
  position: relative;
  height: v-bind('baseKeyHeight_under + "px"');
  align-items: flex-start;
  margin-bottom: 8px;
}

.keyboard-row:last-child {
  display: flex;
  justify-content: space-between;
  margin-left: -20px;
  padding: 0 10px;
}

.key {
  position: relative;
  margin-right: 4px;
  background-color: #f8f8f8;
  border: 1px solid #a6bfff;
  border-radius: 4px;
  display: flex;
  color: white;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  cursor: pointer;
}

.key.active {
  background-color: #73c1f1;
  transform: translateY(2px);
  box-shadow: 0 1px 0 #222;
  border-color: #91d5ff;
}

/* 上面键盘选择的键位样式 */
.key.selected {
  box-shadow: 0 0 0 3px #ff9900;
  z-index: 10;
  transform: scale(1.05);
}

/* 下面键盘选择的键码样式 */
.key.selectedForRemap {
  box-shadow: 0 0 0 3px #73c1f1;
  z-index: 10;
  transform: scale(1.05);
}

.key-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  padding: 2px 4px;
  font-size: 10px;
}

/* 放大上面键盘的字体 */
.keyboard-container .key-value {
  font-size: 14px; /* 从10px增加到14px */
  margin-top: 2px;
  font-weight: bold;
}

.status {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  margin-top: 20px;
  border-top: 4px #ccc solid;
  padding: 15px;
  background-color: #121212;
  color: white;
  width: 100%;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}
.seleters{
  position: absolute;
  display: flex;
  top: 0;
  left: 0;
  flex-direction: column;
  align-items: flex-start;
  padding: 10px 15px;
  min-width: 100px;
}

.radio-group {
  display: flex;
  flex-direction: row;
  gap: 12px;
}

.radio-group :deep(.el-radio-button) {
  margin: 0;
}

.radio-group :deep(.el-radio-button__inner) {
  padding: 10px 15px;
  font-size: 14px;
  border-radius: 4px;
}

.nav_Select{
  width: 80px;
  margin-left: 10px; 
  margin-top: -4px;
}

.keyboard-display .key-label {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2px;
  font-size: 12px;
  word-break: break-word;
  text-align: center;
}

.keyboard-display .key.active {
  background-color: #a6bfff;
  border-color: #91d5ff;
}

.keyboard-display .key-label {
  background: rgba(255, 255, 255, 0.7);
}

.keyboard-display .key-value {
  font-size: 10px;
  color: #333;
}

.vertical-radio-group {
  display: flex;
  flex-direction: column;
}

.radio-group :deep(.el-radio-button__inner) {
  width: 100%;
  text-align: center;
  background-color: #FDFDFD; /* 未选中时的灰色背景 */
  color: #91d5ff; /* 未选中时的白色文字 */
  border: 1px solid #FDFDFD;
}

.radio-group :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background-color: #91d5ff; /* 选中时的白色背景 */
  color: #FDFDFD; /* 选中时的灰色文字 */
  border-color: #91d5ff;
  box-shadow: none;
}

.radio-group :deep(.el-radio-button__inner:hover) {
  background-color: #47b3f6; /* 悬停时的稍亮灰色 */
  color: white;
}
</style>