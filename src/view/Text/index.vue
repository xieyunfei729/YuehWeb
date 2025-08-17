<template>
  <div class="keyboard-tester" tabindex="0">
    <div class="under">
      <div class="nav">
        <span>层</span>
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
              axisSelected: key.selected
            }]"
            @mousedown="key.type === 'key' && toggleKeyboardKey(key)"
            :style="{
              width: key.width + 'px',
              height: key.height + 'px',
              '--row-span': key.isTall ? 2 : 1,
              'background-color': getKeyColor(key),
              'margin-right': keyIndex === row.length - 1 ? '0' : '4px'
            }"
          >
              <div v-if="key.type === 'key'" class="key-label">
              <template v-if="activeTab === 'performance'">
                <div class="key-value">{{ key.values[tier] }}</div>
                <div v-if="adParams[key.code]" class="key-params">
                  <div>T: {{ adParams[key.code].norm_press_distance }}</div>
                  <div>DZ: {{ adParams[key.code].dead_zone_bottom }}</div>
                  <div v-if="enableRT">P: {{ adParams[key.code].SEN_PRESS }}</div>
                  <div v-if="enableRT">R: {{ adParams[key.code].SEN_RETURN }}</div>
                </div>
              </template>
              <template v-else-if="activeTab === 'calibration'">
                <div v-if="calibrationData[key.code]" class="key-params">
                  <div>V1: {{ calibrationData[key.code].val1 }}</div>
                  <div>V2: {{ calibrationData[key.code].val2 }}</div>
                </div>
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
      <div class="tab-buttons">
        <button v-for="tab in tabs" 
                :key="tab.id" 
                :class="{ active: activeTab === tab.id }"
                @click="activeTab = tab.id">
          {{ tab.label }}
        </button>
      </div>
      <div class="tab-content">
        <div v-if="activeTab === 'switch'">
          <div class="switch-content">
          <!-- 左侧按钮组 -->
          <div class="button-group">
            <button class="axis-button" @click="selectWASD">选择WASD</button>
            <button class="axis-button" @click="selectAll">全选</button>
            <button class="axis-button" @click="deselectAll">全不选</button>
            <button class="axis-button save-button" @click="saveChanges">保存更改</button>
          </div>
          <!-- 右侧轴体选择 -->
          <div class="axis-selection">
            <h3>选择轴体类型</h3>
            <div class="axis-options">
              <div 
                v-for="axis in axisTypes" 
                :key="axis.id"
                :class="['axis-option', { selected: selectedAxis === axis.id }]"
                @click="selectAxis(axis.id)"
              >
                <div class="axis-color" :style="{ backgroundColor: axis.color }"></div>
                <div class="axis-name">{{ axis.name }}</div>
              </div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="activeTab === 'calibration'">
          <div class="axis-selection">
            <h3>选择轴体类型</h3>
            <pre>校准步骤：
1.需校准操作请先点击【开始校准】按钮，等待约5S
2.对需校准的按键以平时正常的按键力度按到底部并进行按键晃动，直到按键显示绿色时说明校准成功
3. 对需要校准的按键全部校准OK后点击【保存校准】
惫注¡
若按校准步骤2未校准成功的按键，可逐步增加按压力度并进行按键晃动，直到按键变绿色校准成功。</pre>
          </div>
          <button  class="axis-button save-button" @click="saveChanges">开始校准</button>
        </div>
        <div v-if="activeTab === 'performance'">
          <div class="switch-content">
          <!-- 左侧按钮组 -->
          <div class="button-group">
            <button class="axis-button" @click="selectWASD">选择WASD</button>
            <button class="axis-button" @click="selectAll">全选</button>
            <button class="axis-button" @click="deselectAll">全不选</button>
            <button class="axis-button save-button" @click="saveChanges">保存更改</button>
          </div>
          <!-- 右侧轴体选择 -->
          <div class="axiser-selection" style="margin-top: -30px;">
            <div class="selection1">
              <h3>设置触发键程(单位:mm)</h3>
              <pre>
非RT模式:等同于传统键盘的触发位置点
RT模式:代表顶部死区
              </pre>
              <div class="selection2">
                <img src="@/assets/img/image.png" alt=""/>
                <label>100(mm):</label>
                <el-slider v-model="value" vertical height="120px" />
              </div>
              
            </div>
            <div class="selection1">
              <el-switch v-model="enableRT" active-color="#13ce66" inactive-color="#ff4949" />
              <h3>快速触发（单位:um）</h3>
              <span>
                根据您自己的喜好调整RT的触发键程和重置键程
              </span>
              <span>按下灵敏度{{ 100 }}</span>
              <el-slider v-model="value1" :disabled="!enableRT"/>
              <span>抬起灵敏度{{ 100 }}</span>
              <el-slider v-model="value1" :disabled="!enableRT" />
            </div>
            <div class="selection1">
              <el-switch v-model="enableDeadZone" active-color="#13ce66" inactive-color="#ff4949" />
              <h3>死区设置(单位:um)</h3>
              <pre>
顶部死区是为了减少误触，
底部死区是为了减少断触底部死区
              </pre>
              <div class="selection2">
                <el-slider v-model="value" vertical height="120px" :disabled="!enableDeadZone"/>
                <label>100(mm):</label>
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
import { ref, watch, onMounted, computed } from 'vue';
import useUserStore from '@/stores/useUserStore'
import { ElMessage } from 'element-plus';
import { getKeycodeLabel } from '@/utils/keycodes';
import { getKeycodeName } from '@/utils/keycodes_v6';

const useUserstore = useUserStore();
const baseKeyWidth = 55;
const baseKeyHeight = 55;
const pressedKeys = ref(new Set());
const keyboardLayout = ref([]);
const tier = ref(0);
const maxtier = ref(0); 
const chunkSize = 28;
const adParams = ref({});
const calibrationData = ref({});
const enableRT = ref(false);
const enableDeadZone = ref(false);
const value = ref(50);
const value1 = ref(70);

const tabs = [
  { id: 'switch', label: '轴体' },
  { id: 'calibration', label: '按键校准' },
  { id: 'performance', label: '性能' },
  { id: 'dks', label: 'DKS' },
  { id: 'spcd', label: 'SPCD' }
];
const activeTab = ref('performance');
const axisTypes = ref([
  { id: 17, name: '佳达隆瓷玉轴', color: '#00FF00' },
  { id: 33, name: 'V轴', color: '#FFFF00' },
]);

const maxRowWidth = computed(() => {
  let max = 0;
  keyboardLayout.value.forEach(row => {
    const rowWidth = row.reduce((sum, key) => sum + key.width + 4, 0);
    if (rowWidth > max) max = rowWidth;
  });
  return max + 15;
});

watch(() => useUserstore.keyboard, (newVal) => {
  if (newVal) {
    generateKeyboardLayout();  
    if (useUserstore.keymapData && useUserstore.keymapData.length > 0) {
      updateKeyValues();
    } else {
      fetchKeymapData();
    }
  }
});

const selectAxis = (axisId) => {
  selectedAxis.value = axisId;
};

onMounted(() => {
  if (useUserstore.keyboard) {
    generateKeyboardLayout();  
    fetchAdParams();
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
    row.forEach(item => {
      if (typeof item === 'string') {
        const matrix = item.split(',').map(Number);
        const row = matrix[0];
        const col = matrix[1];
        const axisInfo = useUserstore.getAxisForKey(row, col);
        newRow.push({
          type: 'key',
          code: `key-${row}-${col}`,
          matrix: matrix,
          width: currentWidth,
          height: baseKeyHeight,
          index: keyIndex++,
          values: [],
          selected: false,
          axisType: axisInfo?.id || 0,
          color: axisInfo?.color || ''
        });
        currentWidth = baseKeyWidth;
      } else if (item.w) {
        currentWidth = item.w * baseKeyWidth;
      }
    });
    layout.push(newRow);
  });
  keyboardLayout.value = layout;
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
    useUserstore.setKeymapData(keymapData);
    updateKeyValues();
  } catch (error) {
    console.error('获取键盘映射数据失败:', error);
    ElMessage.error(`获取键盘映射数据失败: ${error.message}`);
  }
};

// 从设备获取AD参数
const fetchAdParams = async () => {  
  try {
    const command = new Uint8Array(32);
    command[0] = 0x38; // func
    command[1] = 0x38; // code
    command[2] = 0x30; // key_param
    await useUserstore.hidDevice.sendReport(0x0, command);
    let adc_up_head = await waitForResponse();
    let try_count = 10;
    let e_flag = 0;
    while (try_count > 0) {
      if (adc_up_head && adc_up_head.length === 32 && 
          adc_up_head[0] === 0xAA && adc_up_head[1] === 0x55) {
        console.log("收到 0xAA 55！");
        e_flag = 1;
      } else {
        console.log(`数据不对，重新尝试... ${try_count} data=${adc_up_head} **********`);
      }
      
      if (e_flag) {
        console.log("发送报文头成功，下面将读键盘上报信息");
        break;
      }
      
      try_count--;
      adc_up_head = await waitForResponse();
    }
    
    if (!e_flag) {
      throw new Error(`尝试${try_count}次后，没有收到回复aa 55!`);
    }
    
    // 3. 循环接收数据帧
    let max_try = 10;
    let adc_param;
    
    while (max_try > 0) {
      adc_param = await waitForResponse();  


      console.log("--------------");
      
      console.log(adc_param);
          
      // 检查数据包类型
      if (adc_param[0] === 0x28 && adc_param[1] === 0x01) {
        if (adc_param[2] === 0xFF) {
          // 解析有效按键参数
          const row_col = adc_param[3];
          const row = row_col >> 5;       // 高5位为行号
          const col = row_col & 0x1F;     // 低5位为列号
          const rtmode = adc_param[4];
          if(adc_param[4] == 1){
            const dead_zone_bottom = (adc_param[8] << 8) | adc_param[7];        // 小端序
            const SEN_PRESS = (adc_param[10] << 8) | adc_param[9];              // 小端序
            const SEN_RETURN = (adc_param[12] << 8) | adc_param[11];  
          }
          const norm_press_distance = (adc_param[6] << 8) | adc_param[5];     // 小端序
          // 小端序
          const zhouti_type = adc_param[13];
          // 查找轴体类型名称和颜色
          let zhouti_name = '未知轴体';
          let zhouti_color = '#FFFFFF';
          const axis = axisTypes.value.find(a => a.id === zhouti_type);
          if (axis) {
            zhouti_color = axis.color
          }

          // 将解析出的数据存储在userStore中
          const keyCode = `key-${row}-${col}`;
          // console.log('--------------------------------');
          // console.log(`按键位置: 行 ${row}, 列 ${col}`);
          // console.log(`工作模式: ${rtmode}`);
          // console.log(`标准按下距离: ${norm_press_distance}`);
          // console.log(`底部死区: ${dead_zone_bottom}`);
          // console.log(`按下灵敏度: ${SEN_PRESS}`);
          // console.log(`回弹灵敏度: ${SEN_RETURN}`);
          // console.log(`轴体类型: ${zhouti_type} (${zhouti_name})`);
          // console.log(`轴体颜色: ${zhouti_color}`);
          // console.log('--------------------------------');
          useUserstore.updateAdParam(keyCode, {
            row, col, rtmode, norm_press_distance, dead_zone_bottom, 
            SEN_PRESS, SEN_RETURN, zhouti_type, zhouti_name, zhouti_color
          });

          keyboardLayout.value = keyboardLayout.value.map(row => {
            return row.map(key => {
              if (key.type === 'key' && key.matrix[0] === row && key.matrix[1] === col) {
                return {
                  ...key,
                  color: zhouti_color
                };
              }
              return key;
            });
          });
          
          // 查找对应的UI按键并更新颜色
          // keyboardLayout.value.forEach(row => {
          //   row.forEach(key => {
          //     if (key.type === 'key' && key.matrix[0] === row && key.matrix[1] === col) {
          //       key.color = zhouti_color;
          //     }
          //   });
          // });
        } else if (adc_param[2] === 0xFA) {
          // 结束包
          ElMessage.success('AD参数获取完成');
          break;
        }
      } else {
        max_try--;
        console.log(`正在尝试重新:try count=${max_try}`);
      }
    }
    
    if (max_try <= 0) {
      throw new Error('尝试次数用尽，未完成AD参数获取');
    }
  } catch (error) {
    console.error('获取键盘AD参数失败:', error);
    ElMessage.error(`获取键盘参数失败: ${error.message}`);
  }
};

const waitForResponse = async () => {
  return new Promise((resolve, reject) => {
    const handler = (event) => {
      const data = new Uint8Array(event.data.buffer);
      resolve(data);
    };
    
    useUserstore.hidDevice.addEventListener('inputreport', handler);
    
    // 设置超时
    setTimeout(() => {
      useUserstore.hidDevice.removeEventListener('inputreport', handler);
      resolve(null);
    }, 2000);
  });
};

// 更新用户存储中的轴体信息
const updateUserStoreAxleInfo = () => {
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        const axisInfo = axisTypes.value.find(axis => axis.id === selectedAxis.value);
        if (axisInfo) {
          useUserstore.updateAxisForKey(
            key.matrix[0], 
            key.matrix[1], 
            { id: axisInfo.id, name: axisInfo.name, color: axisInfo.color }
          );
        }
      }
    });
  });
};

const updateKeyValues = () => {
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


const selectedAxis = ref(0); // 当前选中的轴体ID


// 选择WASD按键
const selectWASD = () => {
  deselectAll();
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.values && key.values[tier.value]) {
        const label = key.values[tier.value].toUpperCase(); // 转为大写比较
        if (['W', 'A', 'S', 'D'].includes(label)) {
          key.selected = true;
        }
      }
    });
  });
};
// 全选按钮
const selectAll = () => {
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key') {
        key.selected = true;
      }
    });
  });
};
// 全不选按钮
const deselectAll = () => {
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key') {
        key.selected = false;
      }
    });
  });
};

// 保存更改按钮
const saveChanges = () => {
  updateUserStoreAxleInfo();
  ElMessage.success(`已保存${selectedAxis.value}轴体配置`);
  if (activeTab.value === 'calibration') {
    calibrationData.value = {};
    keyboardLayout.value.forEach(row => {
      row.forEach(key => {
        if (key.type === 'key') {
          // 模拟校准数据
          calibrationData.value[key.code] = {
            val1: Math.floor(Math.random() * 100),
            val2: Math.floor(Math.random() * 100)
          };
        }
      });
    });
  }
};

const toggleKeyboardKey = (key) => {
  if (key.type === 'key') {
    if (activeTab.value === 'switch') {
      key.selected = !key.selected;
    } 
    else {
      pressedKeys.value.add(key.code);
      setTimeout(() => {
        pressedKeys.value.delete(key.code);
      }, 200);
    }
  }
};

const getKeyColor = (key) => {
  if (key.type !== 'key') return '#444';
  
  // 1. 编辑模式下的选择优先级最高
  if (key.selected && selectedAxis.value !== null) {
    const selectedAxisObj = axisTypes.value.find(axis => axis.id === selectedAxis.value);
    if (selectedAxisObj) return selectedAxisObj.color;
  }
  
  // 2. 使用按键自身的颜色属性
  if (key.color) return key.color;
  
  // 3. 尝试从用户存储中获取轴体颜色
  const axisInfo = useUserstore.getAxisForKey(key.matrix[0], key.matrix[1]);
  if (axisInfo && axisInfo.color) {
    return axisInfo.color;
  }
  
  // 4. 尝试从AD参数中获取颜色
  const adParam = adParams.value[key.code];
  if (adParam && adParam.zhouti_color) {
    return adParam.zhouti_color;
  }
  
  // 默认颜色
  return '#444';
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
  background-color: #f5f5f5;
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
  justify-content: center;
  width: v-bind('maxRowWidth + "px"');
}

.keyboard-row:last-child {
  justify-content: space-between;
  padding: 0 10px;
}

.key {
  position: relative;
  margin-right: 4px;
  background-color: #f8f8f8;
  border: 1px solid #ddd;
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

.nav_Select{
  width: 80px;
  margin-left: 10px; 
  margin-top: -4px;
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
  height: 38vh;
  text-align: left;
  justify-content: center;
  gap: 2px;
  margin-top: 10px;
  background-color: #333;
  color: white;
  width: 100%;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}






.tab-buttons button {
  padding: 10px 20px;
  background-color: transparent;
  color: #ccc;
  border: none;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s;
  border-bottom: 2px solid #ccc;
}

.tab-buttons button.active {
  color: white;
  background-color: #555;
  border-bottom: 2px solid #30a9f5;
}

.tab-content {
  padding: 15px;
}


.switch-content {
  display: flex;
  height: 100%;
}

.button-group {
  display: flex;
  flex-direction: column;
  width: 30%;
  padding-right: 15px;
  gap: 15px;
}

.axis-button {
  padding: 12px;
  background-color: #444;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.3s;
  text-align: center;
}

.axis-button:hover {
  background-color: #555;
}

.save-button {
  background-color: #1e81b0;
}

.save-button:hover {
  background-color: #16658a;
}

.axis-selection {
  width: 70%;
  padding: 15px;
  border-left: 1px solid #555;
}

.axiser-selection {
  display: flex; 
  width: 70%;
  padding: 15px;
  border-left: 1px solid #555;
}

.selection1{
  border-right: 1px solid #555;
  padding-left: 30px;
  margin-top: -20px;
  padding-right: 30px;
  display: grid;
  h3{
    font-size: 18px;
  }
}

.selection2{
  display: flex;
  padding-left: 15px;
  img{
    height: 100px;
    height: 100px;
  }
  label{
    margin-top: 30px;
    margin-left: 20px;
  }
}

.axis-options {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  margin-top: 15px;
}

.axis-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  padding: 10px;
  border-radius: 6px;
  transition: all 0.3s;
}

.axis-option.selected {
  background-color: #555;
  box-shadow: 0 0 0 2px #30a9f5;
}

.axis-color {
  width: 60px;
  height: 60px;
  border-radius: 10%;
  margin-bottom: 8px;
}

.axis-name {
  font-size: 14px;
}

/* 添加键盘按键选中样式 */
.key.axisSelected {
  box-shadow: 0 0 0 3px #ff6600;
}  

.key-params {
  font-size: 8px;
  line-height: 1.1;
  margin-top: 2px;
}

/* 调整键标签布局 */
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
}
</style>