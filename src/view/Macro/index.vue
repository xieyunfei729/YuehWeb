<template>
  <div class="container">
    <div class="header">
      <div class="tabs">
        <div 
          v-for="n in 16" 
          :key="n" 
          @click="currentMacro = n-1"
          :class="['tab', { active: currentMacro === n-1 }]"
        >
          宏 {{ n-1 }}
        </div>
      </div>
    </div>

        <div class="controls">
      <div class="control-group">
        <button class="btn btn-success" @click="saveMacro">
          <i class="fas fa-save"></i> 保存宏
        </button>
        <button class="btn btn-primary" @click="loadMacro">
          <i class="fas fa-folder-open"></i> 恢复宏
        </button>
      </div>
      
      <div class="control-group">
        <button 
          :class="['btn', recording ? 'btn-danger btn-record' : 'btn-primary']" 
          @click="toggleRecording"
        >
          <i :class="['fas', recording ? 'fa-stop-circle' : 'fa-record-vinyl']"></i> 
          {{ recording ? '结束录制' : '开始录制' }}
        </button>
      </div>
    </div>
    
    <div class="main-container">
      <div class="editor-container">
        <div class="section-title">
          <span>宏 {{ currentMacro  }} 步骤列表</span>
          <button class="btn btn-primary" @click="addStep">
            <i class="fas fa-plus"></i> 添加步骤
          </button>
        </div>
        <div class="steps-list">
          <div 
            v-for="(step, index) in macros[currentMacro].steps" 
            :key="step.id" 
            class="step-item"
          >
            <div class="step-number">{{ index + 1 }}</div>
            <div class="step-action">
              <select 
                class="action-select" 
                v-model="step.type" 
                @change="handleActionChange(step)"
              >
                <option value="press">按下</option>
                <option value="release">抬起</option>
                <option value="tap">敲击</option>
                <option value="delay">延时</option>
              </select>
              
              <div 
                v-if="step.type !== 'delay'" 
                class="keys-display" 
                @click="openKeyboardForStep(step)"
              >
                <div v-for="key in step.keys" :key="key" class="key-chip">
                  {{ key }} <i class="fas fa-times" @click.stop="removeKeyFromStep(step, key)"></i>
                </div>
                <div v-if="!step.keys.length" class="placeholder">
                  点击选择按键...
                </div>
              </div>
              
              <input 
                v-else 
                type="number" 
                class="delay-input" 
                v-model.number="step.delay" 
                min="1" 
                max="100000"
                placeholder="毫秒"
                @input="validateDelay(step)"
              >
            </div>
            
            <div class="actions">
              <button 
                class="btn-action" 
                @click="moveStepUp(index)" 
                :disabled="index === 0"
              >
                <el-icon><ArrowUpBold /></el-icon>
              </button>
              <button 
                class="btn-action" 
                @click="moveStepDown(index)" 
                :disabled="index === macros[currentMacro].steps.length - 1"
              >
                <el-icon><ArrowDownBold /></el-icon>
              </button>
              <button class="btn-action btn-delete" @click="deleteStep(index)">
                <el-icon><DeleteFilled /></el-icon>
              </button>
            </div>
          </div>
          
          <div v-if="!macros[currentMacro].steps.length" class="no-steps">
            <p style="text-align: center; padding: 30px; color: #fff;">暂无步骤，请添加步骤...</p>
          </div>
        </div>
      </div>
      
      <div class="preview-container">
        <div class="section-title">
          <span>宏 {{ currentMacro }} 预览</span>
        </div>
        <div class="preview-content">
          <p>步骤总数: <strong>{{ macros[currentMacro].steps.length }}</strong>步</p>
          <div v-if="macros[currentMacro].steps.length" style="margin-top: 20px;">
            <div v-for="(step, index) in macros[currentMacro].steps" :key="step.id" class="step-preview">
              <div style="margin: 8px 0; padding-left: 10px; border-top: 1px solid #4169e1;">
                <p>{{ index + 1 }}. {{ actionTypeMap[step.type] }}</p>
                <div v-if="step.type !== 'delay'">
                  <p>按键: <span style="color: #4169e1;">{{ step.keys.join('键、 ')+'键' }}</span></p>
                </div>
                <div v-else>
                  <p>延时: <span style="color: #4169e1;">{{ step.delay }} 毫秒</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 键盘弹出层 -->
    <div class="keyboard-popup" :class="{ active: showKeyboardPopup }">
      <div class="popup-header">
        <h3>选择按键（可多选）</h3>
      </div>

      <div class="status">
        <div class="seleters">
          <div class="radio-group">
            <el-radio-group v-model="currentDisplayLayout" size="small">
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
                selected: selectedKeys.some(k => k.matrix.join(',') === key.matrix.join(','))
              }]"
              @click="toggleKeySelection(key)"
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


      <div style="text-align: center; margin-top: 15px;">
        <button class="btn btn-primary" @click="applySelectedKeys">
          <i class="fas fa-check"></i> 确认选择
        </button>
        <button class="btn btn-secondary" @click="clearSelection" style="margin-left: 10px;">
          <i class="fas fa-times"></i> 清除选择
        </button>
        <button class="btn btn-danger" @click="closeKeyboardPopup" style="margin-left: auto;">
          <i class="fas fa-times-circle"></i> 关闭键盘
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive ,onMounted,watch ,nextTick } from 'vue';
import { ElRadioGroup, ElRadioButton } from 'element-plus'
import { ElMessage } from 'element-plus';
import { keyboardLayouts } from '@/utils/keyboard-layouts';
import { getKeycodeLabel } from '@/utils/keycodes';
import { getKeycodeName } from '@/utils/keycodes_v6';
import useUserStore from '@/stores/useUserStore'


const useUserstore = useUserStore();
// 宏操作命令ID
const MACRO_COUNT_CMD = 0x0c;
const SET_MACRO_CMD = 0x0f;
const GET_MACRO_CMD = 0x0e;
const chunkSize = 28;
// 响应式数据
const currentMacro = ref(0);
const recording = ref(false);
const showKeyboardPopup = ref(false);
const currentStepForKeys = ref(null);

const currentDisplayLayout = ref('main');
const baseKeyWidth_under = 43;
const baseKeyHeight_under = 33;
const displayKeyboardLayout = ref([]);
const pressedKeys = ref(new Set());
const selectedKeys = ref([]);

const actionToTag = {
  press: 2,
  release: 3,
  tap: 1,
  delay: 4,
};

const actionTypeMap = reactive({
  press: '按下按键',
  release: '释放按键',
  tap: '敲击按键',
  delay: '延时'
});

const fetchMacroCount = async () => {
  try {
    const command = new Uint8Array(32);
    command[0] = MACRO_COUNT_CMD;
    
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForDeviceResponse(2000);
    
    if (response && response.length > 0 && response[0] === MACRO_COUNT_CMD) {
      return response[1]; // 返回宏数量
    }
    
    return 0;
  } catch (error) {
    console.error('获取宏数量失败:', error);
    return 0;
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
        
        if (isNaN(rawValue)) {
            console.error(`Invalid keycode: ${keycode} at ${matrix}`);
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
      } else if (item.k) {
        currentMarginLeft = item.k * baseWidth;
      } else if (item.w) {
        pendingWidth = item.w * baseWidth;
      } else if (item.h) {
        pendingHeight = item.h * baseHeight;
      }
    });
    
    layout.push(newRow);
  });
  displayKeyboardLayout.value = layout;
};

const closeKeyboardPopup = () => {
  showKeyboardPopup.value = false;
};

const validateMacroSteps = (steps) => {
  const keyState = new Map(); // 记录每个按键的状态：按下次数 - 抬起次数
  
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    
    if (step.type === 'delay') continue; // 延时步骤跳过
    
    step.keys.forEach(key => {
      if (!keyState.has(key)) {
        keyState.set(key, { press: 0, release: 0 });
      }
      
      const state = keyState.get(key);
      
      switch (step.type) {
        case 'press':
          state.press++;
          break;
        case 'release':
          state.release++;
          break;
        case 'tap':
          state.press++;
          state.release++;
          break;
      }
    });
  }
  
  // 检查每个按键的状态
  const errors = [];
  for (const [key, state] of keyState.entries()) {
    if (state.press !== state.release) {
      if (state.press > state.release) {
        errors.push(`按键 "${key}" 缺少抬起操作，需要添加 ${state.press - state.release} 个抬起动作`);
      } else {
        errors.push(`按键 "${key}" 缺少按下操作，需要添加 ${state.release - state.press} 个按下动作`);
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors
  };
};

const toggleKeySelection = (key) => {
  if (key.type !== 'key') return;
  
  const keyStr = key.matrix.join(',');
  const index = selectedKeys.value.findIndex(k => k.matrix.join(',') === keyStr);
  
  if (index >= 0) {
    // 如果已经选中，则取消选择
    selectedKeys.value.splice(index, 1);
  } else {
    // 否则添加到选中列表
    selectedKeys.value.push(key);
  }
  displayKeyboardLayout.value = [...displayKeyboardLayout.value];
};

const getKeycodeDisplayValue = (keycode) => {
  try {
    const name = getKeycodeName(keycode);
    return getKeycodeLabel(name) || '?';
  } catch {
    return '?';
  }
};

// 宏数据
const macros = reactive(
  Array(16).fill().map(() => ({
    id: Date.now() + Math.random(),
    steps: [],
  }))
);

const restoreSelection = (prevSelectedValues) => {
  selectedKeys.value = []; // 清空当前选中
  for (const row of displayKeyboardLayout.value) {
    for (const key of row) {
      if (key.type === 'key' && prevSelectedValues.includes(key.value)) {
        selectedKeys.value.push(key); // 只添加在新布局中存在的键
      }
    }
  }
};

// 方法
const addStep = () => {
  macros[currentMacro.value].steps.push({
    id: Date.now(),
    type: 'press',
    keys: [],
    delay: 5
  });
};

// 验证延时值
const validateDelay = (step) => {
  if (step.type === 'delay') {
    if (step.delay < 1) {
      step.delay = 1;
    } else if (step.delay > 100000) {
      step.delay = 100000;
    }
  }
};


const deleteStep = (index) => {
  macros[currentMacro.value].steps.splice(index, 1);
};

const moveStepUp = (index) => {
  if (index > 0) {
    const steps = macros[currentMacro.value].steps;
    [steps[index], steps[index-1]] = [steps[index-1], steps[index]];
  }
};

const moveStepDown = (index) => {
  const steps = macros[currentMacro.value].steps;
  if (index < steps.length - 1) {
    [steps[index], steps[index+1]] = [steps[index+1], steps[index]];
  }
};

const openKeyboardForStep = (step) => {
  currentStepForKeys.value = step;
  selectedKeys.value = []; // 清空之前的选择
  
  if (step.keys && step.keys.length > 0) {
    // 修复：使用新布局而非缓存布局
    for (const row of displayKeyboardLayout.value) {
      for (const key of row) {
        if (key.type === 'key' && step.keys.includes(key.value)) {
          selectedKeys.value.push(key);
        }
      }
    }
  }
  
  showKeyboardPopup.value = true;
};

const applySelectedKeys = () => {
  if (currentStepForKeys.value && selectedKeys.value.length > 0) {
    currentStepForKeys.value.keys = selectedKeys.value.map(key => key.value);
    showKeyboardPopup.value = false;
  } else {
    alert('请至少选择一个按键');
  }
};

const clearSelection = () => {
  selectedKeys.value = [];
};

onMounted(() => {
  generateDisplayKeyboardLayout();
  initMacroEditor();
});

watch(currentDisplayLayout, () => {
  const prevSelectedValues = selectedKeys.value.map(k => k.value);
  generateDisplayKeyboardLayout();
  nextTick(() => {
    restoreSelection(prevSelectedValues);
  });
});

const initMacroEditor = async () => {
  try {
    const macroCount = await fetchMacroCount();
    if (!displayKeyboardLayout.value.length) {
      generateDisplayKeyboardLayout();
    }
    if (macroCount > 0) {
      await loadMacro();
    }
  } catch (error) {
    console.error('初始化失败:', error);
    ElMessage.error(`初始化失败: ${error.message}`);
  }
};


const removeKeyFromStep = (step, key) => {
  step.keys = step.keys.filter(k => k !== key);
};

const handleActionChange = (step) => {
  // 当切换为延时时清除keys
  if (step.type === 'delay') {
    step.keys = [];
    // 设置默认延时
    if (!step.delay) step.delay = 5;
  }
};

// 保存当前宏
const saveMacro = async () => {
  const errors = [];
  for (let macroIndex = 0; macroIndex < 16; macroIndex++) {
    const macro = macros[macroIndex];
    const keyActions = {};
    
    // 统计每个按键的动作
    macro.steps.forEach(step => {
      if (step.type === 'press' || step.type === 'release' || step.type === 'tap') {
        step.keys.forEach(key => {
          if (!keyActions[key]) {
            keyActions[key] = { press: 0, release: 0, tap: 0 };
          }
          
          if (step.type === 'press') keyActions[key].press++;
          else if (step.type === 'release') keyActions[key].release++;
          else if (step.type === 'tap') keyActions[key].tap++;
        });
      }
    });
    
    // 检查每个按键的动作是否平衡
    for (const [key, actions] of Object.entries(keyActions)) {
      // 每个tap相当于一次press和一次release
      const totalPress = actions.press + actions.tap;
      const totalRelease = actions.release + actions.tap;
      
      if (totalPress !== totalRelease) {
        errors.push({
          macro: macroIndex,
          key: key,
          pressCount: totalPress,
          releaseCount: totalRelease
        });
      }
    }
  }
  
  // 如果有错误，显示错误信息
  if (errors.length > 0) {
    let errorMessage = '以下宏中存在按键动作不成对的问题：\n';
    errors.forEach(error => {
      errorMessage += `宏 ${error.macro} - 按键 ${error.key}: `;
      errorMessage += `按下次数 (${error.pressCount}) 不等于 抬起次数 (${error.releaseCount})\n`;
    });
    errorMessage += '\n请确保每个按键的按下和抬起动作成对出现！';
    
    ElMessage.error({
      message: errorMessage,
      duration: 10000,
      showClose: true
    });
    return;
  }


  let allMacrosData = [];
  for (let macroIndex = 0; macroIndex < 16; macroIndex++) {
    const macroData = macros[macroIndex];
    const macroBytes = convertStepsToBytes(macroData.steps);
    allMacrosData = [...allMacrosData, ...macroBytes];
  }
  
  // 将数据转换为Uint8Array
  const allBytes = new Uint8Array(allMacrosData);
  if (allBytes.length === 0) {
    ElMessage.warning('没有宏数据需要保存');
    return;
  }

  // 分块发送宏数据，每块28字节
  let offset = 0;
  while (offset < allBytes.length) {
    const command = new Uint8Array(32);

    command[0] = SET_MACRO_CMD; // 0x0F
    command[1] = (offset >> 8) & 0xFF; // 偏移高位
    command[2] = offset & 0xFF;       // 偏移低位
    command[3] = chunkSize;    // 数据长度
    
    // 计算当前块的实际数据长度
    const currentChunkSize = Math.min(chunkSize, allBytes.length - offset);
    // 从宏数据中复制当前块的数据
    const chunkData = allBytes.slice(offset, offset + currentChunkSize);
    command.set(chunkData, 4); // 从第4字节开始设置数据
    
    // 如果当前块数据不足28字节，剩余部分填充0
    if (currentChunkSize < chunkSize) {
      command.fill(0, 4 + currentChunkSize, 32);
    }
    try {
      await useUserstore.hidDevice.sendReport(0x0, command);
      const response = await waitForDeviceResponse(2000);
      
      // 验证响应头 (前4字节)
      if (!response || response.length < 4 || 
          response[0] !== SET_MACRO_CMD || 
          response[1] !== command[1] || 
          response[2] !== command[2] || 
          response[3] !== command[3]) {
        throw new Error('设备响应验证失败');
      }
      
      offset += chunkSize; // 每次偏移28字节
    } catch (error) {
      console.error('保存宏失败:', error);
      ElMessage.error(`保存宏失败: ${error.message}`);
      return;
    }
  }
  ElMessage.success('所有宏保存成功！');
};

const convertStepsToBytes = (steps) => {
  const bytes = [];
  steps.forEach(step => {
    const action = actionToTag[step.type];
    if (step.type === 'delay') {
      bytes.push(0x01);
      bytes.push(action);
      const delay = step.delay;
      const data1 = (delay % 255) + 1;
      const data2 = Math.floor(delay / 255) + 1;
      
      bytes.push(data1);
      bytes.push(data2);
    } else {
      step.keys.forEach(keyName => {
        bytes.push(0x01);
        let keycode = 0;
        for (const row of displayKeyboardLayout.value) {
          for (const key of row) {
            if (key.type === 'key' && key.value === keyName) {
              keycode = key.rawValue;
              break;
            }
          }
          if (keycode) break;
        }
        bytes.push(action);
        bytes.push(keycode);
      });
    }
  });
  bytes.push(0x00);
  
  return new Uint8Array(bytes);
};

const parseBytesToSteps = (bytes) => {
  const steps = [];
  let i = 0;
  
  while (i < bytes.length) {
    // 检查是否有足够的数据
    if (i + 1 >= bytes.length) {
      console.warn("剩余字节不足以构成完整步骤");
      break;
    }
    
    // 检查标记字节 (应该是0x01)
    if (bytes[i] !== 0x01) {
      console.warn("无效的标记字节:", bytes[i]);
      i++;
      continue;
    }
    
    // 第二个字节是动作类型
    const actionByte = bytes[i + 1];
    let actionType;
    
    if (actionByte === actionToTag.delay) {
      actionType = 'delay';
    } else {
      // 按键动作
      actionType = Object.keys(actionToTag).find(
        key => actionToTag[key] === actionByte
      ) || 'press';
    }
    if (actionType === 'delay') {
      if (i + 3 >= bytes.length) {
        console.warn("剩余字节不足以解析延时动作");
        break;
      }
      const data1 = bytes[i + 2];
      const data2 = bytes[i + 3];
      const delayValue = data1 - 1 + (data2 - 1) * 255;
      
      steps.push({
        id: Date.now() + i,
        type: 'delay',
        delay: delayValue,
        keys: []
      });
      
      i += 4; // 前进4个字节 (01 + 04 + data1 + data2)
    } 
    // 处理按键动作
    else {
      if (i + 2 >= bytes.length) {
        console.warn("剩余字节不足以解析按键动作");
        break;
      }
      const keycode = bytes[i + 2];
      let step = steps.find(
        s => s.type === actionType && s.keys && !s.delay
      );
      if (!step) {
        step = {
          id: Date.now() + i,
          type: actionType,
          keys: []
        };
        steps.push(step);
      }
      
      // 添加按键到步骤
      const keyName = getKeycodeDisplayValue(keycode);
      if (keyName !== '?') {
        step.keys.push(keyName);
      }
      i += 3;
    }
  }
  return steps;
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

// 开始/停止录制
const toggleRecording = async () => {
  if (recording.value) {
    // 停止录制
    recording.value = false;
    // 这里可以添加停止录制的逻辑
  } else {
    // 开始录制
    recording.value = true;
    
    // 清空当前宏步骤
    macros[currentMacro.value].steps = [];
    
    // 注册全局按键监听
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  }
};

// 按键按下处理
const handleKeyDown = (event) => {
  if (!recording.value) return;
  
  const key = event.key.toLowerCase();
  const step = {
    id: Date.now(),
    type: 'press',
    keys: [key]
  };
  
  // 添加到当前宏
  macros[currentMacro.value].steps.push(step);
  
  // 阻止默认行为
  event.preventDefault();
};

const loadMacro = async () => {
  try {
    // 清空所有宏
    macros.forEach(macro => {
      macro.steps = [];
    });
    
    let offset = 0;
    let allMacroBytes = [];
    let zeroCount = 0;
    
    // 循环获取所有宏数据，直到找到16个结束标记(0x00)
    while (zeroCount < 16 && offset < 1000) { // 添加偏移量限制防止无限循环
      const command = new Uint8Array(32);
      command[0] = GET_MACRO_CMD; // 0x0E
      command[1] = (offset >> 8) & 0xFF; // 偏移高位
      command[2] = offset & 0xFF;        // 偏移低位
      command[3] = chunkSize;           // 请求长度 0x1C (28字节)
      
      await useUserstore.hidDevice.sendReport(0x0, command);
      const response = await waitForDeviceResponse(2000);
      if (!response || response.length < 4 || 
          response[0] !== GET_MACRO_CMD || 
          response[1] !== command[1] || 
          response[2] !== command[2] || 
          response[3] !== command[3]) {
        throw new Error('设备响应验证失败');
      }
      
      // 提取有效数据 (4-32字节)
      const chunkData = response.slice(4, 4 + chunkSize);
      const chunkDataArray = Array.from(chunkData);
      
      // 添加到总数据
      allMacroBytes = [...allMacroBytes, ...chunkDataArray];
      
      // 计算0x00的数量
      zeroCount += chunkDataArray.filter(byte => byte === 0x00).length;
      
      offset += chunkSize;
    }
    
    // 解析所有宏数据
    let byteIndex = 0;
    let currentMacroIndex = 0;
    
    while (byteIndex < allMacroBytes.length && currentMacroIndex < 16) {
      const macroBytes = [];
      
      // 读取直到遇到0x00结束标记
      while (byteIndex < allMacroBytes.length && allMacroBytes[byteIndex] !== 0x00) {
        macroBytes.push(allMacroBytes[byteIndex]);
        byteIndex++;
      }
      
      // 跳过结束标记
      if (byteIndex < allMacroBytes.length && allMacroBytes[byteIndex] === 0x00) {
        byteIndex++;
      }
      
      // 解析当前宏
      if (macroBytes.length > 0) {
        const steps = parseBytesToSteps(new Uint8Array(macroBytes));
        macros[currentMacroIndex].steps = steps;
      } else {
        // 空宏
        macros[currentMacroIndex].steps = [];
      }
      
      currentMacroIndex++;
    }
  } catch (error) {
    console.error('加载宏失败:', error);
    ElMessage.error(`加载宏失败: ${error.message}`);
  }
};

</script>

<style scoped>

.container {
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.header {
  margin-top: -10px;
  background: #333333;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  padding: 10px;
}

.tabs {
  display: grid;
  grid-template-columns: repeat(16, 1fr);
  gap: 8px;
}

.tab {
  padding: 10px 0;
  color: #fff;
  font-size: 16px;
  background: #2F2F2F;
  border-radius: 8px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
  border: 2px solid transparent;
}

.tab:hover {
  background: rgba(65, 80, 110, 0.9);
}

.tab.active {
  background: rgba(80, 100, 150, 0.9);
  border-color: #6495ed;
  box-shadow: 0 0 15px rgba(100, 149, 237, 0.5);
}

.main-container {
  display: flex;
  gap: 20px;
  height: 60vh;
}

.editor-container, .preview-container {
  flex: 1;
  background: #333333;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  padding: 10px;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.section-title {
  margin-bottom: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  span{
    font-size: 18px;
    font-weight: 500;
    color: #ffffff;
  }
}

.steps-list {
  flex: 1;
  overflow-y: auto;
  max-height: calc(100% - 40px);
  padding-right: 5px
}

.step-item {
  background: #333333;
  border-radius: 8px;
  padding: 6px 15px;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  transition: all 0.3s ease;
  border: 1px solid rgba(100, 149, 237, 0.3);
}

.step-item:hover {
  background: rgba(65, 80, 110, 0.9);
  box-shadow: 0 0 10px rgba(100, 149, 237, 0.3);
}

.step-number {
  background: rgba(100, 149, 237, 0.3);
  color: white;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 14px;
  margin-right: 12px;
  flex-shrink: 0;
}

.step-action {
  flex: 1;
  display: flex;
  gap: 10px;
  align-items: center;
}

.action-select, .delay-input {
  padding: 8px 12px;
  background: #333333;
  border: 1px solid #444;
  border-radius: 6px;
  color: #e0e0e0;
  font-size: 14px;
  width: 100px;
}

.delay-input {
  width: 80px;
}

.keys-display {
  background: #333333;
  padding: 8px 12px;
  border-radius: 6px;
  flex: 1;
  min-height: 37px;
  cursor: pointer;
  border: 1px solid #444;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.key-chip {
  color: #fff;
  background: rgba(65, 105, 225);
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 3px;
}

.placeholder{
  color: #fff;
}
.actions {
  display: flex;
  gap: 8px;
}

.btn-action {
  margin-left: 10px;
  background: rgba(65, 105, 225, 0.7);
  border: none;
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-action:hover {
  background: rgba(65, 105, 225, 1);
  transform: scale(1.1);
}

.btn-delete {
  background: rgba(220, 53, 69, 0.7);
}

.btn-delete:hover {
  background: rgba(220, 53, 69, 1);
}

.preview-content {
  flex: 1;
  color: #fff;
  background: #333333;
  border-radius: 8px;
  padding: 15px;
  overflow-y: auto;
  font-family: monospace;
  font-size: 14px;
  line-height: 1.6;
}

.controls {
  background: #333333;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  padding: 10px;
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.control-group {
  display: flex;
  gap: 10px;
}

.btn {
  padding: 8px 16px;
  border-radius: 8px;
  font-weight: 500;
  font-size: 16px;
  border: none;
  cursor: pointer;
  transition: all 0.3s ease;
}

.btn-primary {
  background: #4169e1;
  color: white;
}

.btn-danger {
  background: #dc3545;
  color: white;
}

.btn-success {
  background: #28a745;
  color: white;
}

.btn-record {
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.7); }
  70% { box-shadow: 0 0 0 10px rgba(220, 53, 69, 0); }
  100% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0); }
}

.btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.3);
}

.keyboard-popup {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  background: rgba(30, 30, 40, 0.95);
  border-top: 2px solid #4169e1;
  padding: 20px;
  box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.4);
  z-index: 1000;
  transform: translateY(100%);
  transition: transform 0.4s ease;
}

.keyboard-popup.active {
  transform: translateY(0);
}

.popup-header {
  display: flex;
  color: #fff;
  justify-content: space-between;
  margin-bottom: 15px;
  align-items: center;
}

.btn-secondary {
  margin-right: 10px;
  background: #6c757d;
  color: white;
}

.btn-secondary:hover {
  background: #5a6268;
}

.key.selected {
  background: #4169e1 !important;
  box-shadow: 0 0 0 3px rgba(65, 105, 225, 0.5);
  transform: scale(1.05);
  z-index: 10;
}

.popup-footer {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  padding: 15px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  margin-top: 15px;
}

.key.active {
  background-color: #73c1f1;
  transform: translateY(2px);
  box-shadow: 0 1px 0 #222;
  border-color: #91d5ff;
}

.keyboard-popup {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  background: rgba(30, 30, 40, 0.95);
  border-top: 2px solid #4169e1;
  padding: 20px;
  box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.4);
  z-index: 1000;
  transform: translateY(100%);
  transition: transform 0.4s ease;
}

.keyboard-popup.active {
  transform: translateY(0);
}

.popup-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 15px;
  align-items: center;
}

.status {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-top: 20px;
  padding: 20px;
  background-color: #333;
  color: white;
  width: 100%;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  border-radius: 8px;
}

.seleters {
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
  flex-direction: column;
  gap: 12px;
}

.keyboard-display {
  margin-left: 400px;
  width: 100%;
  overflow-y: auto;
  max-height: 300px;
}

.keyboard-row_under {
  display: flex;
  position: relative;
  height: v-bind('baseKeyHeight_under + "px"');
  align-items: flex-start;
  margin-bottom: 8px;
}

.keyboard-display .key {
  position: relative;
  margin-right: 4px;
  background-color: #444;
  border: 1px solid #555;
  border-radius: 4px;
  display: flex;
  color: white;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  cursor: pointer;
}

.keyboard-display .key.active {
  background-color: #73c1f1;
  transform: translateY(2px);
  box-shadow: 0 1px 0 #222;
  border-color: #91d5ff;
}

.keyboard-display .key.selectedForRemap {
  box-shadow: 0 0 0 3px #73c1f1;
  z-index: 10;
  transform: scale(1.05);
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

.keyboard-display .key-value {
  font-size: 10px;
  color: #fff;
}

@media (max-width: 768px) {
  .status {
    padding: 10px;
  }
  
  .keyboard-row_under {
    flex-wrap: wrap;
    height: auto;
  }
  
  .keyboard-display .key {
    margin-bottom: 4px;
  }
}

@media (max-width: 992px) {
  .main-container {
    flex-direction: column;
  }
}

@media (max-width: 768px) {
  .tabs {
    grid-template-columns: repeat(4, 1fr);
  }
  
  .step-item {
    flex-wrap: wrap;
  }
  
  .actions {
    margin-top: 10px;
    width: 100%;
    justify-content: flex-end;
  }
  
  .controls {
    flex-direction: column;
  }
  
  .control-group {
    width: 100%;
    justify-content: center;
  }
}
</style>