<template>
  <div class="macro-container">
    <div class="macro-header">
      <h2><i class="el-icon-magic-stick"></i> 宏定义设置</h2>
      <el-divider />
      <el-alert type="info" :closable="false">
        宏定义允许您录制按键序列并分配给特定按键，实现一键触发复杂操作
      </el-alert>
    </div>

    <!-- 宏列表 -->
    <div class="macro-list">
      <el-card class="macro-card" v-for="(macro, index) in macros" :key="macro.id">
        <template #header>
          <div class="macro-card-header">
            <span>宏 #{{ index + 1 }}</span>
            <div class="macro-actions">
              <el-tag type="info">{{ macro.keyBinding || '未绑定' }}</el-tag>
              <el-button 
                size="small" 
                type="primary" 
                @click="assignKey(macro)"
                :disabled="isRecording"
              >
                <i class="el-icon-key"></i> 绑定按键
              </el-button>
              <el-button 
                size="small" 
                :type="isRecording && activeMacro?.id === macro.id ? 'danger' : 'success'"
                @click="toggleRecording(macro)"
              >
                <i class="el-icon-video-play"></i> 
                {{ isRecording && activeMacro?.id === macro.id ? '停止录制' : '开始录制' }}
              </el-button>
              <el-button 
                size="small" 
                type="warning" 
                @click="testMacro(macro)"
                :disabled="!macro.actions.length"
              >
                <i class="el-icon-video-camera"></i> 测试
              </el-button>
              <el-button 
                size="small" 
                type="danger" 
                @click="removeMacro(macro.id)"
              >
                <i class="el-icon-delete"></i> 删除
              </el-button>
            </div>
          </div>
        </template>

        <div class="macro-content">
          <!-- 宏信息 -->
          <div class="macro-info">
            <el-input
              v-model="macro.name"
              placeholder="输入宏名称"
              size="small"
              style="width: 200px; margin-right: 10px;"
            />
            <el-input-number
              v-model="macro.delay"
              :min="0"
              :max="5000"
              :step="100"
              size="small"
              controls-position="right"
            />
            <span style="margin-left: 5px;">ms 延迟</span>
          </div>

          <!-- 录制的动作序列 -->
          <div class="action-sequence">
            <div class="sequence-header">
              <span>动作序列 ({{ macro.actions.length }})</span>
              <el-button 
                size="mini" 
                @click="clearActions(macro.id)"
                :disabled="!macro.actions.length"
              >
                清空序列
              </el-button>
            </div>
            <div class="sequence-items">
              <el-tag
                v-for="(action, idx) in macro.actions"
                :key="idx"
                closable
                @close="removeAction(macro.id, idx)"
                style="margin-right: 5px; margin-bottom: 5px;"
              >
                {{ formatAction(action) }}
              </el-tag>
              <el-empty 
                v-if="!macro.actions.length" 
                description="无录制动作" 
                :image-size="50"
              />
            </div>
          </div>
        </div>
      </el-card>

      <!-- 添加新宏 -->
      <el-card class="add-macro-card">
        <el-button 
          type="primary" 
          plain 
          @click="addNewMacro"
          :disabled="isRecording"
        >
          <i class="el-icon-plus"></i> 添加新宏
        </el-button>
      </el-card>
    </div>

    <!-- 按键绑定对话框 -->
    <el-dialog
      title="绑定按键"
      v-model="keyAssignmentDialogVisible"
      width="30%"
      :close-on-click-modal="false"
    >
      <div class="key-assignment-content">
        <p>请按下您想绑定的按键</p>
        <div class="key-preview">
          <el-tag type="info" size="large" v-if="!pendingKey">等待按键输入...</el-tag>
          <el-tag type="success" size="large" v-else>
            {{ formatKey(pendingKey) }}
          </el-tag>
        </div>
      </div>
      <template #footer>
        <el-button @click="cancelKeyAssignment">取消</el-button>
        <el-button 
          type="primary" 
          @click="confirmKeyAssignment"
          :disabled="!pendingKey"
        >
          确认绑定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useKeyboardStore } from '@/stores/keyboardStore'

const keyboard = useKeyboardStore()

// 宏数据
const macros = computed(() => keyboard.macros)
const isRecording = computed(() => keyboard.isRecording)
const activeMacro = computed(() => keyboard.activeMacro)

// 按键绑定相关
const keyAssignmentDialogVisible = ref(false)
const pendingKey = ref(null)
const macroToBind = ref(null)
const keyListenerActive = ref(false)

// 添加新宏
const addNewMacro = () => {
  keyboard.addMacro({
    id: Date.now().toString(),
    name: `宏 ${keyboard.macros.length + 1}`,
    keyBinding: '',
    delay: 100,
    actions: []
  })
}

// 删除宏
const removeMacro = (id) => {
  ElMessageBox.confirm('确定要删除这个宏吗?', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    keyboard.removeMacro(id)
    ElMessage.success('宏已删除')
  })
}

// 录制控制
const toggleRecording = (macro) => {
  if (isRecording.value && activeMacro.value?.id === macro.id) {
    keyboard.stopRecording()
    ElMessage.success('录制已停止')
  } else {
    if (isRecording.value) {
      keyboard.stopRecording()
    }
    keyboard.startRecording(macro.id)
    ElMessage.info('开始录制 - 请操作您的键盘')
  }
}

// 测试宏
const testMacro = (macro) => {
  keyboard.executeMacro(macro.id)
  ElMessage.success(`正在执行宏: ${macro.name}`)
}

// 清空动作序列
const clearActions = (macroId) => {
  keyboard.clearMacroActions(macroId)
}

// 移除单个动作
const removeAction = (macroId, actionIndex) => {
  keyboard.removeMacroAction(macroId, actionIndex)
}

// 按键绑定流程
const assignKey = (macro) => {
  macroToBind.value = macro
  pendingKey.value = null
  keyAssignmentDialogVisible.value = true
  startKeyListening()
}

const cancelKeyAssignment = () => {
  // stopKeyListening()
  keyAssignmentDialogVisible.value = false
}

const confirmKeyAssignment = () => {
  if (pendingKey.value) {
    keyboard.bindKeyToMacro(macroToBind.value.id, pendingKey.value)
    ElMessage.success(`已绑定按键: ${formatKey(pendingKey.value)}`)
    // stopKeyListening()
    keyAssignmentDialogVisible.value = false
  }
}

// 按键监听
const startKeyListening = () => {
  if (keyListenerActive.value) return
  keyListenerActive.value = true
  
  const handleKeyDown = (e) => {
    e.preventDefault()
    const key = {
      code: e.code,
      key: e.key,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      metaKey: e.metaKey
    }
    pendingKey.value = key
  }
  
  window.addEventListener('keydown', handleKeyDown)
  
  // 保存引用以便移除
  // currentKeyListener.value = handleKeyDown
}

// const stopKeyListening = () => {
//   if (currentKeyListener.value) {
//     window.removeEventListener('keydown', currentKeyListener.value)
//     currentKeyListener.value = null
//   }
//   keyListenerActive.value = false
// }

// 格式化显示
const formatAction = (action) => {
  const modifiers = []
  if (action.ctrlKey) modifiers.push('Ctrl')
  if (action.shiftKey) modifiers.push('Shift')
  if (action.altKey) modifiers.push('Alt')
  if (action.metaKey) modifiers.push('Meta')
  
  return `${modifiers.join('+')}${modifiers.length ? '+' : ''}${action.key} (${action.code})`
}

const formatKey = (key) => {
  const modifiers = []
  if (key.ctrlKey) modifiers.push('Ctrl')
  if (key.shiftKey) modifiers.push('Shift')
  if (key.altKey) modifiers.push('Alt')
  if (key.metaKey) modifiers.push('Meta')
  
  return `${modifiers.join('+')}${modifiers.length ? '+' : ''}${key.key}`
}

// 生命周期
onMounted(() => {
  keyboard.loadMacros()
})

onUnmounted(() => {
  // stopKeyListening()
  if (isRecording.value) {
    keyboard.stopRecording()
  }
})
</script>

<style scoped>
.macro-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.macro-header {
  margin-bottom: 20px;
}

.macro-header h2 {
  display: flex;
  align-items: center;
  color: #303133;
}

.macro-header i {
  margin-right: 10px;
  font-size: 24px;
}

.macro-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(500px, 1fr));
  gap: 20px;
}

.macro-card {
  border-radius: 8px;
  transition: all 0.3s;
}

.macro-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.macro-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.macro-actions {
  display: flex;
  gap: 8px;
}

.macro-content {
  padding: 10px;
}

.macro-info {
  display: flex;
  align-items: center;
  margin-bottom: 15px;
}

.action-sequence {
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 10px;
}

.sequence-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 5px;
  border-bottom: 1px dashed #dcdfe6;
}

.sequence-items {
  min-height: 60px;
  max-height: 200px;
  overflow-y: auto;
}

.add-macro-card {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100px;
}

.key-assignment-content {
  text-align: center;
}

.key-preview {
  margin: 20px 0;
  min-height: 50px;
  display: flex;
  justify-content: center;
  align-items: center;
}

@media (max-width: 768px) {
  .macro-list {
    grid-template-columns: 1fr;
  }
  
  .macro-actions {
    flex-wrap: wrap;
    justify-content: flex-end;
  }
}
</style>