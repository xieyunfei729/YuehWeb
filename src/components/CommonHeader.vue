<template>
    <div class="header">
        <div class="l-content">
            <div class="log">
                <img src="@/assets/大模型.png" alt="">
                <h2>磁轴键盘调试界面</h2>
            </div>
        </div>
        <div class="r-content">
            <div class="tags">
                <el-tag class="nav-tag" @click="navigate('home')">{{ '主页' }}</el-tag>
                <el-tag class="nav-tag" @click="navigate('macro')">{{ '宏定义' }}</el-tag>
                <el-tag class="nav-tag" @click="navigate('lamp')">{{ '灯光' }}</el-tag>
                <el-tag class="nav-tag" @click="navigate('magnetism')">{{ '磁轴' }}</el-tag>
                <el-tag class="nav-tag" @click="navigate('seting')">{{ '设置' }}</el-tag>
            </div>
            <div class="state">
                <el-tooltip effect="dark" :content="tooltipContent" placement="bottom">
                <el-button 
                    size="small" 
                    :type="connectionStatus === 'connected' ? 'success' : connectionStatus === 'disconnected' ? 'danger' : 'warning'"
                    @click="handleConnectionClick"
                    :loading="isChecking"
                >
                    <span v-if="!isChecking">
                    {{ statusText }}
                    </span>
                    <i v-if="connectionStatus === 'connected'" class="el-icon-success"></i>
                    <i v-else-if="connectionStatus === 'disconnected'" class="el-icon-error"></i>
                </el-button>
                </el-tooltip>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus'
import { useKeyboardStore } from '@/stores/keyboardStore'

const keyboard = useKeyboardStore()
const router = useRouter();
const isChecking = ref(false)

// 修改连接状态计算
const connectionStatus = computed(() => {
  return keyboard.connected ? 'connected' : 'disconnected'
})

const navigate = (value)=>{
    router.push('/'+value)
}

// 计算属性和工具提示（改为基于store计算）
const statusText = computed(() => {
  return keyboard.connected ? '已连接' : '未连接'
})

const tooltipContent = computed(() => {
  if (keyboard.connected) {
    return `已连接: ${keyboard.currentDevice?.manufacturerName || '未知设备'}`
  }
  return '点击连接键盘'
})

// 处理连接状态点击
const handleConnectionClick = async () => {
  if (isChecking.value) return
  
  try {
    isChecking.value = true;
    
    if (keyboard.connected) {
      ElMessage.success(`已连接: ${keyboard.currentDevice?.manufacturerName || '外部键盘'}`)
    } else {
      // 修改点2：直接调用 keyboard.connectDevice()
      await keyboard.connectDevice();
      if (keyboard.connected) {
        ElMessage.success('设备连接成功');
      } else {
        ElMessage.warning('连接失败，请检查设备');
      }
    }
  } catch (error) {
    console.error('连接失败:', error);
    ElMessage.error('连接失败: ' + error.message);
  } finally {
    isChecking.value = false;
  }
}

// 初始检测
onMounted(() => {
  keyboard.loadSettings()
})
</script>

<style lang="less" scoped>
.header{
    background-color: #3a3232;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 3px solid #fdfdfd;
    height: 15vh;
}
.l-content{
    margin-left: 2vw;
    .log{
        display: flex;
        align-items: center;
        img{
            margin-top: 1vh;
            height: 5vh;
            width: 5vh;
        }
        h2{
            margin-left: 1vh;
            color: #fff;
            font-size: 30px;
            font-weight: bolder;
        }
    }
}

.r-content{
    margin-right: 2vw;
    display: flex;
    justify-content: center;
}

.state{
    align-items: center;
    justify-content: center;
    width: 100px;
    span{
        color: #fff;
    }
}

.tags {
  padding: 5px 5px;
  display: flex;
  width: 100%;
  align-items: center;
  flex-wrap: wrap;
}

.el-tag {
  font-size: 20px;
  font-weight: bold;
  color: #000;
  background: #fff;
  padding: 15px 15px;
  margin: 5px 5px;
  border-width: 0;
  cursor: pointer;
  transition: all 0.3s ease;

  &.nav-tag:hover {
    background-color: #f5f7fa;
    transform: translateY(-2px);
  }

  &.language-tag {
    margin-left: auto; // 使语言标签靠右
    background-color: #409eff;
    color: white !important;
    &:hover {
      background-color: #79bbff;
    }
  }
}

.el-dropdown-link {
  display: flex;
  align-items: center;
}

.nav-tag:hover {
  background-color: #f5f7fa;
  transform: translateY(-2px);
  color: #0066cc; /* 添加悬停时的颜色变化 */
  box-shadow: 0 4px 12px rgba(0, 102, 204, 0.2); /* 添加悬停时的阴影效果 */
}
</style>