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
              selected: selectedKeyboardKey?.code === key.code,
              'circle-key': key.isCircle
            }]"
            @mousedown="key.type === 'key' && toggleKeyboardKey(key)"
            :style="{
              width: key.width + 'px',
              height: key.height + 'px',
              '--row-span': key.isTall ? 2 : 1,
              'background-color': key.color,
              'margin-left': key.marginLeft + 'px',
              'margin-right': '4px',
              'margin-top': key.marginTop + 'px'
            }"
          >
            <div v-if="key.type === 'key'" class="key-label">
              <template v-if="key.isCircle && key.values[tier] && typeof key.values[tier] === 'object'">
                <div class="key-direction">{{ key.values[tier].icon }}</div>
                <div class="key-value">{{ key.values[tier].label }}</div>
              </template>
              <template v-else>
                <div class="key-value">{{ key.values[tier] }}</div>
              </template>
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
              selectedForRemap: selectedKeyForRemap?.k_rc.join(',') === key.k_rc.join(','),
              'circle-key': key.isCircle
            }]"
            @click="toggleKeyForRemap(key)"
            :style="{
              width: key.width + 'px',
              height: key.isTall ? (baseKeyHeight_under * 2.25) + 'px' : baseKeyHeight_under + 'px',
              'margin-left': key.marginLeft + 'px',
              'margin-right': '4px',
              'margin-top': key.marginTop + 'px',
              'border-radius': key.isCircle ? '50%' : '4px'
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
import { keyboardLayouts } from '@/utils/keyboard-k_pcb';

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

const encoderData = ref([]); // 存储所有旋钮数据
const encoderCount = ref(0);  // 旋钮数量

watch(currentDisplayLayout, () => {
  generateDisplayKeyboardLayout();
});

// 切换显示键盘的键（下面）- 选择/取消选择键码
const toggleKeyForRemap = (key) => {
  if (key.type === 'key') {
    // 使用唯一标识(code)而不是矩阵坐标来判断
    if (selectedKeyForRemap.value && 
        selectedKeyForRemap.value.code === key.code) {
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
  
  let baseYOffset = 0;
  let displayCircleKeyCounter = 0;
  
  keyboardLayout.k_layout.forEach((row, rowIndex) => {
    const newRow = [];
    let currentMarginLeft = 0;
    let currentYOffset = baseYOffset;
    let pendingWidth = baseWidth;
    let pendingHeight = baseHeight;    
    
    row.forEach(item => {
      if (typeof item === 'string') {
        const isCircle = item.includes('\n\n\n\n\n\n\n\n\nrot');
        if (isCircle) {
          displayCircleKeyCounter++;
        }
        let k_rc, keycode;
        if (item.includes(':')) {
          [k_rc, keycode] = item.split(':');
        } else {
          k_rc = item;
          keycode = '0';
        }

        if (k_rc.includes('\n')) {
          k_rc = k_rc.split('\n')[0];
        }
        
        const [row, col] = k_rc.split(',').map(Number);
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
        if (isNaN(rawValue)) {
          rawValue = 0;
        }
        
        const uniqueId = isCircle 
          ? `display-circle-${displayCircleKeyCounter}-${row}-${col}` 
          : `display-key-${row}-${col}`;
          
        newRow.push({
          type: 'key',
          code: uniqueId,
          k_rc: [row, col],
          originalMatrix: [row, col],
          uniqueId: isCircle ? `display-circle-${displayCircleKeyCounter}` : null,
          width: pendingWidth,
          isTall: isTall,
          marginLeft: currentMarginLeft,
          marginTop: currentYOffset * baseHeight,
          value: getKeycodeDisplayValue(rawValue),
          rawValue: rawValue,
          isCircle: isCircle
        });
        
        // 重置为默认值
        currentMarginLeft = 0;
        pendingWidth = baseWidth;
        pendingHeight = baseHeight;

      } else if (item.x !== undefined) {
        currentMarginLeft = item.x * baseWidth;
      } else if (item.w !== undefined) {
        pendingWidth = item.w * baseWidth;
      } else if (item.y !== undefined) {
        currentYOffset = baseYOffset + item.y;
      } else if (item.h !== undefined) {
        pendingHeight = item.h * baseHeight;
      }
    });
    
    layout.push(newRow);
    if (newRow.length > 0) {
      const lastKey = newRow[newRow.length - 1];
      baseYOffset = lastKey.marginTop / baseHeight;
    }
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
    
    // 使用唯一标识(code)而不是矩阵坐标来判断
    if (selectedKeyboardKey.value && 
        selectedKeyboardKey.value.code === key.code) {
      selectedKeyboardKey.value = null;
    } else {
      selectedKeyboardKey.value = key;     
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
  command.fill(0);
  
  try {
    if (selectedKeyboardKey.value.isCircle) {
      const allCircleKeys = [];
      keyboardLayout.value.forEach(row => {
        row.forEach(key => {
          if (key.type === 'key' && key.isCircle) {
            allCircleKeys.push(key);
          }
        });
      });
      const circleKeyIndex = allCircleKeys.findIndex(k => k.code === selectedKeyboardKey.value.code);
      
      if (circleKeyIndex === -1) {
        ElMessage.error('无法确定圆形键的索引');
        return;
      }
      const isLeft = circleKeyIndex % 2 === 0;
      const encoderId = Math.floor(circleKeyIndex / 2); // 旋钮索引
      const clockwise = isLeft ? 0 : 1; 
      
      console.log('圆形键改键信息:', {
        circleKeyIndex,
        encoderId,
        direction: isLeft ? '逆时针(左旋)' : '顺时针(右旋)',
        clockwise
      });
      
      // 设置圆形键改键命令
      command[0] = 0xFE;           // 命令头
      command[1] = 0x04;           // vial_set_encoder
      command[2] = tier.value;      // 当前层
      command[3] = encoderId;        // 旋钮索引
      command[4] = clockwise;        // 0:逆时针(左旋), 1:顺时针(右旋)
      command[5] = (keycodeValue >> 8) & 0xFF; // 键码高字节
      command[6] = keycodeValue & 0xFF;        // 键码低字节
      
    } else {
      // 普通键改键命令
      const k_rc = selectedKeyboardKey.value.originalMatrix || selectedKeyboardKey.value.k_rc;
      
      command[0] = 0x05;            // 命令ID
      command[1] = tier.value;       // 层数
      command[2] = k_rc[0];        // 行
      command[3] = k_rc[1];        // 列
      command[4] = (keycodeValue >> 8) & 0xFF; // 键码高字节
      command[5] = keycodeValue & 0xFF;        // 键码低字节
    }
    
    await useUserstore.hidDevice.sendReport(0x0, command);
    ElMessage.success('改键成功');
    
    setTimeout(() => {
      fetchKeymapData();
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
    const rowWidth = row.reduce((sum, key) => {
      return sum + (key.marginLeft || 0) + key.width + 4;
    }, 0);
    if (rowWidth > max) max = rowWidth;
  });
  return max;
});

watch(() => useUserstore.keyboard, (newVal) => {
  if (newVal) {
    generateKeyboardLayout();  
    generateDisplayKeyboardLayout();
    if (useUserstore.k_layoutData && useUserstore.k_layoutData.length > 0) {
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
    if (useUserstore.k_layoutData && useUserstore.k_layoutData.length > 0) {
      updateKeyValues();
      setTimeout(() => {
        mapEncoderDataToCircleKeys();
      }, 500);
    } else {
      fetchKeymapData();
    }
  }
});

watch(tier, () => {
  updateKeyValues();
  setTimeout(() => {
    mapEncoderDataToCircleKeys();
  }, 100);
});

const generateKeyboardLayout = () => {
  encoderCount.value = 0;
  const layout = [];
  maxtier.value = useUserstore.maxtier;
  let keyIndex = 0;
  const keyboardData = useUserstore.keyboard;
  let absoluteYOffset = 0;
  let circleKeyCounter = 0;
  
  keyboardData.k_pcb?.k_layout.forEach((row, rowIndex) => {
    const newRow = [];
    let currentMarginLeft = 0;
    let currentYOffset = absoluteYOffset;
    let currentWidth = baseKeyWidth;
    let currentHeight = baseKeyHeight;
    
    row.forEach(item => {
      if (typeof item === 'object' && item.y !== undefined) {
        currentYOffset = item.y;
        absoluteYOffset = item.y;
      }
      
      if (typeof item === 'string') {
        const isCircle = item.includes('\n\n\n\n\n\n\n\n\nrot');
        if(isCircle) {
          encoderCount.value++;
          circleKeyCounter++;
        }
        
        let k_rc = item;
        if (item.includes('\n')) {
          k_rc = item.split('\n')[0];
        }
        
        const k_rcArray = k_rc.split(',').map(Number);
        const isTall = currentHeight > baseKeyHeight;
        
        if(keyboardData.k_rc.rows == 5 && keyboardData.k_rc.cols == 5){
          if(rowIndex === 5){currentYOffset = -0.1}
          if(rowIndex === 3){currentYOffset = -0.55}
        }
        
        const uniqueId = isCircle 
          ? `circle-${circleKeyCounter}-${k_rcArray[0]}-${k_rcArray[1]}` 
          : `key-${k_rcArray[0]}-${k_rcArray[1]}`;
        
        newRow.push({
          type: 'key',
          code: uniqueId,
          k_rc: k_rcArray,
          originalMatrix: [...k_rcArray],
          uniqueId: isCircle ? `circle-${circleKeyCounter}` : null, // 存储唯一ID
          width: currentWidth,
          height: currentHeight,
          isTall: isTall,
          marginLeft: currentMarginLeft,
          marginTop: currentYOffset * baseKeyHeight,
          color: '#444',
          index: keyIndex++,
          values: [],
          isCircle: isCircle
        });
        
        // 重置为默认值
        currentWidth = baseKeyWidth;
        currentHeight = baseKeyHeight;
        currentMarginLeft = 0;
      }
      
      if (typeof item === 'object') {
        if (item.x !== undefined) {
          currentMarginLeft = item.x * baseKeyWidth;
        }
        if (item.w !== undefined) {
          currentWidth = item.w * baseKeyWidth;
          if(item.w === 6.25 && keyboardData.k_rc.cols == 15)currentWidth = 6.55 * baseKeyWidth;
          if(item.w === 6.25 && keyboardData.k_rc.cols == 14)currentWidth = 6.65 * baseKeyWidth;
          if(item.w === 2.75)currentWidth = 2.85 * baseKeyWidth;
        }
        if (item.h !== undefined) {
          currentHeight = item.h * baseKeyHeight;
        }
      }
    });
    
    layout.push(newRow);
  });
  keyboardLayout.value = layout;

  if (useUserstore.k_layoutData && useUserstore.k_layoutData.length > 0) {
    updateKeyValues();
  }
};

const fetchKeymapData = async () => {
  if (!useUserstore.hidDevice || !useUserstore.hidDevice.opened) {
    ElMessage.warning('设备未连接，无法获取键盘映射数据');
    return;
  }
  
  const rows = useUserstore.keyboard.k_rc.rows;
  const cols = useUserstore.keyboard.k_rc.cols;
  const totalKeyBytes = rows * cols * maxtier.value * 2;
  
  try {
    const k_layoutData = new Uint8Array(totalKeyBytes);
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
        k_layoutData.set(responseData, offset);
        offset += currentChunkSize;
      }
    }
    useUserstore.setKeymapData(k_layoutData);
    updateKeyValues();
    
  } catch (error) {
    ElMessage.error(`获取键盘映射数据失败: ${error.message}`);
  }
};

const updateKeyValues = () => {
  const k_layoutData = useUserstore.k_layoutData;
  if (!keyboardLayout.value.length || !k_layoutData || k_layoutData.length === 0) {
    return;
  }
  
  const rows = useUserstore.keyboard.k_rc.rows;
  const cols = useUserstore.keyboard.k_rc.cols;
  const totalKeyBytes = rows * cols * maxtier.value * 2;
  
  if (k_layoutData.length < totalKeyBytes) {
    return;
  }

  const circleKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.isCircle) {
        circleKeys.push(key);
      }
    });
  });
  
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key') {
        const rowIndex = key.k_rc[0];
        const colIndex = key.k_rc[1];
        const keyIndex = rowIndex * cols + colIndex;
        const valueOffset = (tier.value * rows * cols * 2) + (keyIndex * 2);
        
        if (valueOffset + 1 < k_layoutData.length) {
          const lowByte = k_layoutData[valueOffset];
          const highByte = k_layoutData[valueOffset + 1];
          const keyValue = (lowByte << 8) | highByte;
 
          const keyName = getKeycodeName(keyValue);
          const keyLabel = getKeycodeLabel(keyName);
          
          if (!key.values) key.values = [];
          if (!key.isCircle || !key.values[tier.value]) {
            key.values[tier.value] = keyLabel;
          }
        }
      }
    });
  });
  
  fetchAllEncoderData();
  
  // 在获取到旋钮数据后，将旋钮数据映射到圆形键
  setTimeout(() => {
    mapEncoderDataToCircleKeys();
  }, 500);
};

// 将旋钮数据映射到圆形键
const mapEncoderDataToCircleKeys = () => {
  if (!encoderData.value || encoderData.value.length === 0) {
    console.log('没有旋钮数据可映射');
    return;
  }
  
  // 获取所有圆形键，并按它们在布局中出现的顺序排序
  const circleKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.isCircle) {
        circleKeys.push(key);
      }
    });
  });
  
  console.log('开始映射旋钮数据到圆形键，当前层:', tier.value);
  console.log('圆形键数量:', circleKeys.length);
  console.log('旋钮数据层数:', encoderData.value.length);
  
  // 确保当前层有旋钮数据
  if (tier.value < encoderData.value.length && encoderData.value[tier.value]) {
    const layerEncoderData = encoderData.value[tier.value];
    console.log(`当前层${tier.value}的旋钮数据:`, layerEncoderData);
    
    // 每个旋钮对应两个圆形键（左旋和右旋）
    for (let i = 0; i < layerEncoderData.length; i++) {
      const encoder = layerEncoderData[i];
      if (encoder) {
        // 每个旋钮对应两个圆形键
        const leftCircleIndex = i * 2;
        const rightCircleIndex = i * 2 + 1;
        
        // 映射左旋值（逆时针）
        if (leftCircleIndex < circleKeys.length) {
          const leftKey = circleKeys[leftCircleIndex];
          if (!leftKey.values) leftKey.values = [];
          leftKey.values[tier.value] = {
            label: encoder.left.label,
            direction: '逆时针',
            directionType: 'left', // 添加方向类型，用于改键判断
            icon: '↶',
            value: encoder.left.value,
            encoderId: i,          // 记录旋钮ID
            clockwise: 0            // 0表示逆时针
          };
          console.log(`映射左旋(逆时针): 圆形键[${leftKey.k_rc}] = ${encoder.left.label}`);
        }
        
        // 映射右旋值（顺时针）
        if (rightCircleIndex < circleKeys.length) {
          const rightKey = circleKeys[rightCircleIndex];
          if (!rightKey.values) rightKey.values = [];
          rightKey.values[tier.value] = {
            label: encoder.right.label,
            direction: '顺时针',
            directionType: 'right', // 添加方向类型，用于改键判断
            icon: '↷',
            value: encoder.right.value,
            encoderId: i,           // 记录旋钮ID
            clockwise: 1             // 1表示顺时针
          };
          console.log(`映射右旋(顺时针): 圆形键[${rightKey.k_rc}] = ${encoder.right.label}`);
        }
      }
    }
  }
};

const fetchAllEncoderData = async () => {
  encoderData.value = [];
  for (let layer = 0; layer < maxtier.value; layer++) {
    for (let encoderId = 0; encoderId < encoderCount.value/2; encoderId++) {
      console.log(`获取旋钮数据 [层${layer},旋钮${encoderId}]:`);
      
      const command = new Uint8Array(32);
      command.fill(0);
      command[0] = 0xFE;
      command[1] = 0x03;
      command[2] = layer;
      command[3] = encoderId;
      
      try {
        await useUserstore.hidDevice.sendReport(0x0, command);
        const response = await waitForDeviceResponse(2000);
        const leftHigh = response[0];
        const leftLow = response[1];
        const rightHigh = response[2];
        const rightLow = response[3];
        
        const leftValue = (leftHigh << 8) | leftLow;
        const rightValue = (rightHigh << 8) | rightLow;
        
        if (!encoderData.value[layer]) {
          encoderData.value[layer] = [];
        }
        
        encoderData.value[layer][encoderId] = {
          left: {
            high: leftHigh,
            low: leftLow,
            value: leftValue,
            label: getKeycodeDisplayValue(leftValue)
          },
          right: {
            high: rightHigh,
            low: rightLow,
            value: rightValue,
            label: getKeycodeDisplayValue(rightValue)
          }
        };
        
      } catch (error) {
        console.error(`获取旋钮数据失败 [层${layer},旋钮${encoderId}]:`, error);
      }
    }
  }
  console.log(encoderData.value);
  mapEncoderDataToCircleKeys();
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
  justify-content: flex-start;
  width: v-bind('maxRowWidth + "px"');
  position: relative;
}
.keyboard-row_under {
  display: flex;
  position: relative;
  height: v-bind('baseKeyHeight_under + "px"');
  align-items: flex-start;
  margin-bottom: 8px;
  justify-content: flex-start;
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
  flex-shrink: 0;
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

.keyboard-container .key-value {
  font-size: 14px;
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
  background-color: #FDFDFD;
  color: #91d5ff;
  border: 1px solid #FDFDFD;
}

.radio-group :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background-color: #91d5ff;
  color: #FDFDFD;
  border-color: #91d5ff;
  box-shadow: none;
}

.radio-group :deep(.el-radio-button__inner:hover) {
  background-color: #47b3f6;
  color: white;
}

.key.circle-key {
  border-radius: 50% !important;
  background-color: #ffaa00;
}

.key.circle-key .key-label {
  border-radius: 50%;
}

.key.circle-key .key-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2px;
}

.key.circle-key .key-direction {
  font-size: 22px;
  line-height: 1;
  margin-top: -5px;
  margin-bottom: -5px;
}

.key.circle-key .key-value {
  font-size: 12px;
  font-weight: bold;
  line-height: 1.2;
  text-align: center;
  white-space: pre-wrap;
  word-break: break-word;
}

.key.circle-key .key-direction-label {
  font-size: 8px;
  opacity: 0.8;
  margin-top: 2px;
  line-height: 1;
}
</style>  