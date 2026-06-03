<template>
    <div class="header">
        <div class="l-content">
            <div class="log">
                <img src="@/assets/logo.jpg" alt="">
                <h2>磁轴键盘</h2>
            </div>
        </div>
        <div class="r-content">
            <div class="tags">
                <el-tag class="nav-tag" @click="navigate('home')">{{ '改键' }}</el-tag>
                <el-tag class="nav-tag" @click="navigate('macro')">{{ '宏定义' }}</el-tag>
                <el-tag class="nav-tag" @click="navigate('lamp')">{{ '灯光' }}</el-tag>
                <el-tag class="nav-tag" @click="navigate('magnetism')" v-if="!showMagnetismTab" >{{ '磁轴' }}</el-tag>
                <!-- <el-tag class="nav-tag" @click="navigate('Text')">{{ '测试' }}</el-tag> -->
                <el-tag class="nav-tag" @click="navigate('seting')">{{ '设置' }}</el-tag>
            </div>
            <div class="state">
                <el-tooltip effect="dark" :content="tooltipContent" placement="bottom">
                <el-button 
                    size="small" 
                    :type="connectionStatus === 'connected' ? 'success' : connectionStatus === 'disconnected' ? 'danger' : 'warning'"
                    @click="navigate('seting')"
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
import { ref, onMounted, computed,watch  } from 'vue'
import { useRouter } from 'vue-router';
import useUserStore from '@/stores/useUserStore'

const useUserstore = useUserStore();

const router = useRouter();
const isChecking = ref(false)

const showMagnetismTab = computed(() => {
    if (!useUserstore.windows || useUserstore.windows.length === 0) {
        return false;
    }
    return useUserstore.windows.includes(0x37);
})

// 修改连接状态计算
const connectionStatus = computed(() => {
  return !useUserstore.isConnecting ? 'connected' : 'disconnected'
})

const navigate = (value)=>{
    router.push('/'+value)
}

// 计算属性和工具提示（改为基于store计算）
const statusText = computed(() => {
  return !useUserstore.isConnecting ? useUserstore.keyboard.name : '未连接'
})

// const checkWindowsData = () => {
//     console.log('windows数据:', useUserstore.windows);
//     if (useUserstore.windows && useUserstore.windows.length > 0) {
//         console.log('包含0x37(磁轴):', useUserstore.windows.includes(0x37));
//     }
// }

onMounted(async () => {
  router.push('/'+'home')
});

// watch(() => useUserstore.windows, (newVal) => {
//     if (newVal) {
//         checkWindowsData();
//     }
// }, { deep: true });


</script>

<style lang="less" scoped>
.header{
    background-color: #121212;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 3px solid #fdfdfd;
    height: 15vh;
}
.l-content{
  margin-bottom: 2vh;
    margin-left: 2vw;
    .log{
        display: flex;
        align-items: center;
        img{
            margin-top: 1vh;
            height: 5vh;
         //   width: 5vh;
            
        }
        h2{
            margin-left: 1vh;
            margin-bottom: -1vh;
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
    margin-top: 12px;
    justify-content: center;
    width: 100px;
    span{
        color: #fff;
    }
}

.tags {
user-select: none;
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