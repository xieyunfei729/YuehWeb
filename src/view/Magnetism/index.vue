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
              axisSelected: key.selected,
              calibrated: isCalibrated(key),
              calibrating: isKeyCalibrating(key)
            }]"
            @mousedown="key.type === 'key' && toggleKeyboardKey(key, $event)"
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
                  <template v-if="adParams[key.code].rtmode === 0">
                    <div class="single-param top-center"> {{ adParams[key.code].norm_press_distance }}</div>
                  </template>
                  <template v-else-if="adParams[key.code].rtmode === 1">
                    <div class="multi-param top-left"> {{ adParams[key.code].norm_press_distance }}</div>
                    <div class="multi-param top-right"> {{ adParams[key.code].dead_zone_bottom }}</div>
                    <div class="multi-param bottom-left"> {{ adParams[key.code].SEN_PRESS }}</div>
                    <div class="multi-param bottom-right"> {{ adParams[key.code].SEN_RETURN }}</div>
                  </template>
                </div>
              </template>
              <template v-else-if="activeTab === 'calibration'">
                <div v-if="calibrationData[key.code]" class="calibration-params">
                  <div class="calibration-top">{{ calibrationData[key.code].val1 }}</div>
                  <div class="key-value">{{ key.values[tier] }}</div>
                  <div class="calibration-bottom">{{ calibrationData[key.code].val2 }}</div>
                </div>
                <div v-else  class="calibration-params">
                  <div class="key-value">{{ key.values[tier] }}</div>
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
                @click="changeactiveTab( tab.id)">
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
          <button        
            class="calibration-button" 
            :class="{
              'start-calibration': !isCalibrating,
              'save-calibration': isCalibrating}"
            @click="saveChanges"
          >
            {{ isCalibrating  ? '保存校准' : '开始校准' }}
          </button>
          <div v-if="isCalibrating" class="calibration-progress">
            校准进行中... 请按键进行校准
          </div>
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
            <label>触发键程: {{ triggerDistance }}</label>
            <el-slider 
              v-model="triggerDistance" 
              vertical 
              height="120px" 
              :min="currentMin" 
              :max="currentMax" 
              :step="0.01"
            />
          </div>
        </div>
        <div class="selection1">
          <h3>快速触发（单位:mm）</h3>
          <span>按下灵敏度: {{ pressSensitivity }}</span>
          <el-slider 
            v-model="pressSensitivity" 
            :min="0.01" 
            :max="1" 
            :step="0.01"
            :disabled="!enableRT"
          />
          <span>抬起灵敏度: {{ returnSensitivity }}</span>
          <el-slider 
            v-model="returnSensitivity" 
            :min="0.01" 
            :max="1" 
            :step="0.01"
            :disabled="!enableRT"
          />
        </div>
        <div class="selection1">
          <div class="switchselect">
            <span>RT模式</span>
            <el-switch v-model="enableRT" @change="handleRTModeChange" active-color="#13ce66" inactive-color="#ff4949" />
          </div>
          <h3>死区设置(单位:mm)</h3>
          <pre>
顶部死区是为了减少误触，
底部死区是为了减少断触底部死区
          </pre>
          <div class="selection2">
            <el-slider 
              v-model="deadZoneBottom" 
              vertical 
              height="120px" 
              :min="0" 
              :max="1" 
              :step="0.01"
              :disabled="!enableRT"
            />
            <label>顶部死区: {{ deadZoneBottom }}</label>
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
const isSettingFromKey = ref(false);
const adParams = computed(() => useUserstore.adParams);
const calibrationData = ref({});
const enableRT = ref(false);
const calibrationStatus = ref({}); // 存储按键校准状态
const calibrationValues = ref({}); // 存储按键校准值
const isCalibrating = ref(false);

// 添加新的响应式变量
const triggerDistance = ref(0.1); // 设置触发键程
const pressSensitivity = ref(0.01); // 按下灵敏度
const returnSensitivity = ref(0.01); // 抬起灵敏度
const deadZoneBottom = ref(0.1); // 顶部死区
const currentKey = ref(null); // 当前选中的按键

const tabs = [
  { id: 'switch', label: '轴体' },
  { id: 'calibration', label: '按键校准' },
  { id: 'performance', label: '性能' },
  { id: 'dks', label: 'DKS' },
  { id: 'spcd', label: 'SOCD' }
];
const activeTab = ref('performance');
const axisTypes = ref([
  { id: 17, name: '佳达隆瓷玉轴', color: '#00FF00' ,max : 3.3},
  { id: 33, name: 'V轴', color: '#FFFF00' ,max: 3.3},
]);

const maxRowWidth = computed(() => {
  let max = 0;
  keyboardLayout.value.forEach(row => {
    const rowWidth = row.reduce((sum, key) => sum + key.width + 4, 0);
    if (rowWidth > max) max = rowWidth;
  });
  return max + 15;
});

const currentMax = computed(() => {
  if (!currentKey.value) return 3.3;
  
  const keyCode = currentKey.value.code;
  const adParam = adParams.value[keyCode];
  if (!adParam) return 3.3;
  
  // 非RT模式使用轴体类型的最大值
  const axis = axisTypes.value.find(a => a.id === adParam.zhouti_type);
  return axis ? axis.max : 3.3;
});

const currentMin = computed(() => {
  if (!currentKey.value) return 0.1;
  
  const keyCode = currentKey.value.code;
  const adParam = adParams.value[keyCode];
  if (!adParam) return 0.1;
  
  // RT模式最小值为0
  return adParam.rtmode === 1 ? 0 : 0.1;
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

// 监听滚动条变化
watch([triggerDistance, pressSensitivity, returnSensitivity, deadZoneBottom], () => {
  // 获取所有选中的按键
    if (isSettingFromKey.value) {
    isSettingFromKey.value = false;
    return;
  }

  const selectedKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        selectedKeys.push(key);
      }
    });
  });
  
  // 更新所有选中按键的参数
  selectedKeys.forEach(key => {
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    
    if (adParam) {
      if (adParam.rtmode === 0) {
        adParam.norm_press_distance = triggerDistance.value;
      } else if (adParam.rtmode === 1) {
        adParam.norm_press_distance = triggerDistance.value;
        adParam.SEN_PRESS = pressSensitivity.value;
        adParam.SEN_RETURN = returnSensitivity.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      }
      
      useUserstore.updateAdParam(keyCode, adParam);
    }
  });
});

// 监听RT模式开关
watch(enableRT, (newVal) => {
  // 如果是按键点击触发的更新，不执行批量更新
  if (isSettingFromKey.value) {
    isSettingFromKey.value = false;
    return;
  }
  
  // 获取所有选中的按键
  const selectedKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        selectedKeys.push(key);
      }
    });
  });
  
  // 更新所有选中按键的RT模式和相关参数
  selectedKeys.forEach(key => {
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    
    if (adParam) {
      // 更新RT模式
      adParam.rtmode = newVal ? 1 : 0;
      
      // 同时更新所有相关参数
      if (newVal) {
        // RT模式默认值
        adParam.norm_press_distance = triggerDistance.value;
        adParam.SEN_PRESS = pressSensitivity.value;
        adParam.SEN_RETURN = returnSensitivity.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      } else {
        // 非RT模式默认值
        adParam.norm_press_distance = triggerDistance.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      }
      
      useUserstore.updateAdParam(keyCode, adParam);
    }
  });
});

const handleRTModeChange = (newVal) => {
  // 设置标志位，表示这是开关触发的更新
  isSettingFromKey.value = true;
  setTimeout(() => {
    isSettingFromKey.value = false;
  }, 10);
  // 获取所有选中的按键
  const selectedKeys = [];
  keyboardLayout.value.forEach(row => {
    row.forEach(key => {
      if (key.type === 'key' && key.selected) {
        selectedKeys.push(key);
      }
    });
  });
  
  if (selectedKeys.length === 0) {
    ElMessage.warning('请至少选择一个按键');
    return;
  }
  
  // 更新所有选中按键的RT模式和相关参数
  selectedKeys.forEach(key => {
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    
    if (adParam) {
      // 更新RT模式
      adParam.rtmode = newVal ? 1 : 0;
      
      // 同时更新所有相关参数
      if (newVal) {
        // RT模式默认值
        adParam.norm_press_distance = triggerDistance.value;
        adParam.SEN_PRESS = pressSensitivity.value;
        adParam.SEN_RETURN = returnSensitivity.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      } else {
        // 非RT模式默认值
        adParam.norm_press_distance = triggerDistance.value;
        adParam.dead_zone_bottom = deadZoneBottom.value;
      }
      
      useUserstore.updateAdParam(keyCode, adParam);
    }
  });
  
  // 重置标志位
  nextTick(() => {
    // 更新UI状态
    keyboardLayout.value = [...keyboardLayout.value];
    
    // 重置标志位
    isSettingFromKey.value = false;
  });
};

const changeactiveTab = (tab) => {
  activeTab.value = tab;
  deselectAll();
  calibrationStatus.value = {};
  calibrationData.value = {};
  if(tab === 'switch'){
    keyboardLayout.value = keyboardLayout.value.map(rowArr => {
      return rowArr.map(k => {
        if (k.type === 'key') {
          return {
            ...k,
            color: k.color
          };
        }
        return '#444';
      });
    });
  }
}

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
      // console.log("--------------");
      
      // console.log(adc_param);
          
      // 检查数据包类型
      if (adc_param[0] === 0x28 && adc_param[1] === 0x01) {
        if (adc_param[2] === 0xFF) {
          // 解析有效按键参数
          const row_col = adc_param[3];
          const row = row_col >> 5;       // 高5位为行号
          const col = row_col & 0x1F;     // 低5位为列号
          const rtmode = adc_param[4];
          const dead_zone_bottom  = ((adc_param[8] << 8) | adc_param[7])/1000;        // 小端序
          const SEN_PRESS = ((adc_param[10] << 8) | adc_param[9])/1000;              // 小端序
          const SEN_RETURN = ((adc_param[12] << 8) | adc_param[11])/1000;  
          const norm_press_distance  = ((adc_param[6] << 8) | adc_param[5])/1000;     // 小端序
          const zhouti_type = adc_param[13];
          let zhouti_name = '未知轴体';
          let zhouti_color = '#FFFFFF';
          const axis = axisTypes.value.find(a => a.id === zhouti_type);
          if (axis) {
            zhouti_color = axis.color
          }
          const keyCode = `key-${row}-${col}`;
          useUserstore.updateAdParam(keyCode, {
            row, col, rtmode, norm_press_distance, 
            SEN_PRESS, SEN_RETURN,dead_zone_bottom,  zhouti_type, zhouti_name, zhouti_color,
            dead_zone_top: 0.1 // 默认顶部死区
          });
          keyboardLayout.value = keyboardLayout.value.map(rowArr => {
            return rowArr.map(k => {
              if (k.type === 'key' && k.matrix[0] === row && k.matrix[1] === col) {
                return {
                  ...k,
                  color: zhouti_color
                };
              }
              return k;
            });
          });
        } else if (adc_param[2] === 0xFA) {

          break;
        }
      } else {
        max_try--;
        console.log(`正在尝试重新:try count=${max_try}`);
      }
    }
  } catch (error) {
    console.error('获取键盘AD参数失败:', error);
  }
};


const waitForResponse = async () => {
  return new Promise((resolve, reject) => {
    const handler = (event) => {
      const data = new Uint8Array(event.data.buffer);
      resolve(data);
    };
    useUserstore.hidDevice.addEventListener('inputreport', handler);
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
const saveChanges = async () => {
  if (activeTab.value === 'calibration') {
    if (isCalibrating.value) {
      saveCalibration();
    } else {
      startCalibration();
    }
  } else if (activeTab.value === 'switch') {
    try {
      const selectedKeys = [];
      keyboardLayout.value.forEach(row => {
        row.forEach(key => {
          if (key.type === 'key' && key.selected) {
            selectedKeys.push({
              row: key.matrix[0],
              col: key.matrix[1],
              axisType: selectedAxis.value
            });
          }
        });
      });
      if (selectedKeys.length === 0) {
        ElMessage.warning('请至少选择一个按键');
        return;
      }
      const headerCommand = new Uint8Array(32);
      headerCommand[0] = 0x37; // 下发帧头第一个字节
      headerCommand[1] = 0x34; // 下发帧头第二个字节
      headerCommand[3] = selectedKeys.length; // 数据帧的数量
      await useUserstore.hidDevice.sendReport(0x0, headerCommand);

      let response = await waitForResponse();
      let retryCount = 10;
      while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
        response = await waitForResponse();
        retryCount--;
      }
      if (retryCount === 0) {
        throw new Error('未收到帧头的应答');
      }
      for (const key of selectedKeys) {
        const keyCommand = new Uint8Array(32);
        keyCommand[0] = 0x81; // 数据帧标识
        // 坐标：行占高5位，列占低5位
        keyCommand[1] = (key.row << 5) | key.col;
        keyCommand[2] = key.axisType; // 轴体类型
        await useUserstore.hidDevice.sendReport(0x0, keyCommand);
        response = await waitForResponse();
        retryCount = 10;
        while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
          response = await waitForResponse();
          retryCount--;
        }
        if (retryCount === 0) {
          throw new Error(`按键(${key.row},${key.col})的应答未收到`);
        }
      }
      const layerCommand = new Uint8Array(32);
      layerCommand[0] = 0x5A;
      layerCommand[1] = 0xA5;

      await useUserstore.hidDevice.sendReport(0x0, layerCommand);
      response = await waitForResponse();

      ElMessage.success('轴体配置保存成功');
      const axisInfo = axisTypes.value.find(axis => axis.id === selectedAxis.value);
        if (axisInfo) {
          selectedKeys.forEach(key => {
            const keyCode = `key-${key.row}-${key.col}`;
            const adParam = adParams.value[keyCode];
            if (adParam) {
              adParam.zhouti_type = axisInfo.id;
              adParam.zhouti_color = axisInfo.color;
              // 更新键盘布局中的颜色
              keyboardLayout.value = keyboardLayout.value.map(rowArr => {
                return rowArr.map(k => {
                  if (k.type === 'key' && k.matrix[0] === key.row && k.matrix[1] === key.col) {
                    return {
                      ...k,
                      color: axisInfo.color
                    };
                  }
                  return k;
                });
              });
            }
          });
        }
      updateUserStoreAxleInfo();
      deselectAll();
      updateKeyValues();
    } catch (error) {
      console.error('保存轴体配置失败:', error);
      ElMessage.error(`保存轴体配置失败: ${error.message}`);
    }
  }else if (activeTab.value === 'performance') {
    try {
      // 1. 收集选中的按键
      const selectedKeys = [];
      keyboardLayout.value.forEach(row => {
        row.forEach(key => {
          if (key.type === 'key' && key.selected) {
            const keyCode = key.code;
            const adParam = adParams.value[keyCode];
            if (adParam) {
              selectedKeys.push({
                row: key.matrix[0],
                col: key.matrix[1],
                adParam: { ...adParam } // 避免直接修改store中的对象
              });
            }
          }
        });
      });

      if (selectedKeys.length === 0) {
        ElMessage.warning('请至少选择一个按键');
        return;
      }

      // 2. 发送帧头 (0x37 0x33 [帧数量])
      const headerCommand = new Uint8Array(32);
      headerCommand[0] = 0x37;
      headerCommand[1] = 0x33;
      headerCommand[3] = selectedKeys.length; // 数据帧数量

      await useUserstore.hidDevice.sendReport(0x0, headerCommand);

      // 3. 等待上报应答帧 (0xAA 0x55)
      let response = await waitForResponse();
      let retryCount = 10;
      while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
        response = await waitForResponse();
        retryCount--;
      }
      if (retryCount === 0) {
        throw new Error('未收到帧头的应答');
      }

      // 4. 逐个发送按键数据帧
      for (const key of selectedKeys) {
        const { row, col, adParam } = key;
        const keyCommand = new Uint8Array(32);
        keyCommand[0] = 0x81; // 代表后边是坐标
        keyCommand[1] = (row << 5) | col; // 坐标
        
        // RT模式
        keyCommand[2] = adParam.rtmode; // 0或1
        
        // 将浮点数转换为整数（乘以1000），并拆分为高8位和低8位
        // norm_press_distance (触发键程)
        const norm_press_distance = Math.round(adParam.norm_press_distance * 1000);
        keyCommand[3] = norm_press_distance & 0xFF; // 低字节
        keyCommand[4] = (norm_press_distance >> 8) & 0xFF; // 高字节
        
        // dead_zone_bottom (底部死区)
        const dead_zone_bottom = Math.round(adParam.dead_zone_bottom * 1000);
        keyCommand[5] = dead_zone_bottom & 0xFF; // 低字节
        keyCommand[6] = (dead_zone_bottom >> 8) & 0xFF; // 高字节
        
        // SEN_PRESS (按下灵敏度)
        const SEN_PRESS = Math.round(adParam.SEN_PRESS * 1000);
        keyCommand[7] = SEN_PRESS & 0xFF; // 低字节
        keyCommand[8] = (SEN_PRESS >> 8) & 0xFF; // 高字节
        
        // SEN_RETURN (抬起灵敏度)
        const SEN_RETURN = Math.round(adParam.SEN_RETURN * 1000);
        keyCommand[9] = SEN_RETURN & 0xFF; // 低字节
        keyCommand[10] = (SEN_RETURN >> 8) & 0xFF; // 高字节

        await useUserstore.hidDevice.sendReport(0x0, keyCommand);
        
        // 等待上报应答帧 (0xAA 0x55)
        response = await waitForResponse();
        retryCount = 10;
        while (retryCount > 0 && !(response && response[0] === 0xAA && response[1] === 0x55)) {
          response = await waitForResponse();
          retryCount--;
        }
        
        if (retryCount === 0) {
          throw new Error(`按键(${row},${col})的应答未收到`);
        }
      }
      
      // 5. 接收设备返回的帧头（直接丢弃）
      response = await waitForResponse();
      // 这里不检查，直接丢弃
      
      ElMessage.success('性能参数保存成功');
    } catch (error) {
      console.error('保存性能参数失败:', error);
      ElMessage.error(`保存性能参数失败: ${error.message}`);
    }
  }
};

const toggleKeyboardKey = (key, event) => {
  if (key.type === 'key') {
    if (activeTab.value === 'switch') {
      key.selected = !key.selected;
    } else if (activeTab.value === 'performance') {
      // 设置标志位，表示这是按键点击触发的更新
      isSettingFromKey.value = true;
      
      
      // 切换当前按键的选中状态
      key.selected = !key.selected;
      currentKey.value = key;
      
      const keyCode = key.code;
      const adParam = adParams.value[keyCode];
      
      if (adParam) {
        // 更新RT开关状态
        enableRT.value = adParam.rtmode === 1;
        
        // 根据模式设置滚动条值
        if (adParam.rtmode === 0) {
          triggerDistance.value = adParam.norm_press_distance;
        } else if (adParam.rtmode === 1) {
          triggerDistance.value = adParam.norm_press_distance;
          pressSensitivity.value = adParam.SEN_PRESS;
          returnSensitivity.value = adParam.SEN_RETURN;
          deadZoneBottom.value = adParam.dead_zone_bottom;
        }
      }
    } else {
      pressedKeys.value.add(key.code);
      setTimeout(() => {
        pressedKeys.value.delete(key.code);
      }, 200);
    }
  }
};

const getKeyColor = (key) => {
  if (key.type !== 'key') return '#444';
  if (activeTab.value === 'switch') {

    if (key.selected && selectedAxis.value !== null) {
      const selectedAxisObj = axisTypes.value.find(axis => axis.id === selectedAxis.value);
      if (selectedAxisObj) return selectedAxisObj.color;
    }
    if (key.color) return key.color;
    const axisInfo = useUserstore.getAxisForKey(key.matrix[0], key.matrix[1]);
    if (axisInfo && axisInfo.color) {
      return axisInfo.color;
    }
    const keyCode = key.code;
    const adParam = adParams.value[keyCode];
    if (adParam && adParam.zhouti_color) {
      return adParam.zhouti_color;
    }
  }
  return '#444';
};

const isKeyCalibrating = (key) => {
  const keyCode = key.code;
  return calibrationStatus.value[keyCode] === false; // 状态为0表示正在校准
};

// 开始校准
const startCalibration = async () => {
  try {
    isCalibrating.value = true;
    calibrationStatus.value = {};
    calibrationValues.value = {};
    
    // 发送启动校准命令 (0x38 0x38 0x31)
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x38;
    command[2] = 0x31;
    await useUserstore.hidDevice.sendReport(0x0, command);
    
    // 等待设备回复 0xaa 0x55
    let reply = await waitForResponse();
    let tryCount = 10;
    while (tryCount > 0 && !(reply[0] === 0xAA && reply[1] === 0x55)) {
      reply = await waitForResponse();
      tryCount--;
    }
    
    if (tryCount === 0) {
      throw new Error('未收到设备校准启动确认');
    }
    
    ElMessage.success('校准已启动，请按键进行校准');
    
    // 监听校准数据
    startCalibrationDataListener();
    
  } catch (error) {
    console.error('启动校准失败:', error);
    ElMessage.error(`启动校准失败: ${error.message}`);
    isCalibrating.value = false;
  }
};

// 监听校准数据
const startCalibrationDataListener = async () => {
  while (isCalibrating.value) {
    const report = await waitForResponse(1000);
    if (!report) continue;
    
    // 检查是否是校准数据帧 (0x28 0x02)
    if (report[0] === 0x28 && report[1] === 0x02) {
      // 解析校准数据
      const coord = report[3];
      const row = coord >> 5;       // 高5位为行号
      const col = coord & 0x1F;     // 低5位为列号
      const status = report[4];     // 校准状态
      const topAdLow = report[5];
      const topAdHigh = report[6];
      const botAdLow = report[7];
      const botAdHigh = report[8];
      
      const topAd = (topAdHigh << 8) | topAdLow;
      const botAd = (botAdHigh << 8) | botAdLow;
      
      const keyCode = `key-${row}-${col}`;
      // console.log(keyCode+"    "+status+"   =  "+topAd+" "+botAd);
      
      // 更新校准状态
      calibrationStatus.value = {
        ...calibrationStatus.value,
        [keyCode]: status === 1
      };
      
      // 更新校准值 - 这里修复了问题
      calibrationData.value = {
        ...calibrationData.value,
        [keyCode]: {
          val1: topAd, // 顶部值
          val2: botAd  // 底部值
        }
      };
    }
    // 检查是否收到结束帧 (0xFA)
    else if (report[2] === 0xFA) {
      ElMessage.success('所有按键校准完成');
      isCalibrating.value = false;
      break;
    }
  }
};

// 保存校准
const saveCalibration = async () => {
  try {
    // 发送保存校准命令 (0x38 0x38 0x32)
    const command = new Uint8Array(32);
    command[0] = 0x38;
    command[1] = 0x38;
    command[2] = 0x32;
    await useUserstore.hidDevice.sendReport(0x0, command);
    
    // 丢弃设备回复 (0xaa 0x55)
    await waitForResponse();
    ElMessage.success('校准数据已保存');
    isCalibrating.value = false;

  } catch (error) {
    console.error('保存校准失败:', error);
    ElMessage.error(`保存校准失败: ${error.message}`);
  }
};

// 检查按键是否已校准
const isCalibrated = (key) => {
  const keyCode = key.code;
  return calibrationStatus.value[keyCode] === true; // 状态为1表示校准成功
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
  padding-left: 40px;
  margin-top: -20px;
  padding-right: 40px;
  display: grid;
  h3{
    font-size: 18px;
  }
  .switchselect{
    display: flex;
    margin-top: -10px;
    margin-left: -75px;
    span{
      margin-top: 5px;
    }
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
    width: 100px;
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


.key-params {
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  pointer-events: none; /* 防止点击参数时干扰按键点击 */
}

/* 非RT模式：单个参数样式 */
.single-param {
  position: absolute;
  color: #00ff00; /* 绿色字体 */
  font-size: 10px; /* 小字体 */
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7); /* 添加文字阴影提高可读性 */
}

.top-center {
  top: 5px;
  left: 50%;
  transform: translateX(-50%);
}

/* RT模式：四个参数样式 */
.multi-param {
  position: absolute;
  color: #00ff00; /* 绿色字体 */
  font-size: 9px; /* 更小的字体 */
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7); /* 添加文字阴影提高可读性 */
}

.top-left {
  top: 3px;
  left: 3px;
}

.top-right {
  top: 3px;
  right: 3px;
}

.bottom-left {
  bottom: 3px;
  left: 3px;
}

.bottom-right {
  bottom: 3px;
  right: 3px;
}

/* 调整键值显示位置 */
.key-value {
  position: relative;
  z-index: 1; /* 确保键值显示在参数上方 */
}

.calibration-params {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.calibration-top {
  position: absolute;
  top: 1px;
  color: #00ff00; /* 绿色字体 */
  font-size: 10px;
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7);
}

.calibration-bottom {
  position: absolute;
  bottom: 1px;
  color: #00ff00; /* 绿色字体 */
  font-size: 10px;
  font-weight: bold;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.7);
}

/* 确保键值在中间 */
.key-value {
  position: relative;
  z-index: 1;
}

.key.calibrating {
  animation: pulse 1.5s infinite;
  background-color: #444 !important; /* 校准中的蓝色 */
}

@keyframes pulse {
  0% { background-color: #e9edf7; }
  50% { background-color: #7dd3fc; }
  100% { background-color: #e9edf7; }
}

.key.calibrated {
  background-color: #00ff00 !important; /* 校准成功的绿色 */
}

.calibration-button {
  padding: 15px 30px;
  font-size: 18px;
  font-weight: bold;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  text-align: center;
  width: 200px; /* 设置固定宽度 */
  margin: 20px auto; /* 居中显示 */
  display: block; /* 块级元素 */
}

.start-calibration {
  background-color: #13ce66; /* 绿色 */
  color: white;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.save-calibration {
  background-color: #1e81b0; /* 蓝色 */
  color: white;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.start-calibration:hover {
  background-color: #0fa958;
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
}

.save-calibration:hover {
  background-color: #16658a;
  transform: translateY(-2px);
  box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3);
}

.calibration-progress {
  text-align: center;
  font-size: 16px;
  color: #ff9900;
  margin-top: 15px;
  font-weight: bold;
}
</style>