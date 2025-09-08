<template>
    <el-dialog v-model="useUserstore.init">
        <el-card class="setting-card">
        <template #header>
          <div class="card-header">
            <i class="el-icon-connection"></i>
            <span>键盘连接设置</span>
          </div>
        </template>

        <!-- 修改设备连接部分 -->
        <div class="setting-item">
          <span class="label">设备状态：</span>
          <el-tag :type="'danger'">
            {{ '未连接' }}
          </el-tag>
          <span class="device-info">
            {{ deviceInfo }}
          </span>
          <el-button style="margin-left: 30px;" type="success" @click="connectDevice"
            :loading="isConnected">
            <i class="el-icon-link"></i>
            {{ isConnected ? '连接中...' : '连接设备' }}
          </el-button>
          {{ deviceStatus }}
        </div>
        <!-- <el-alert title="需要手动连接一次设备才能启用自动连接" type="info" :closable="false"
        show-icon style="margin-top: 10px;" /> -->
      </el-card>
    </el-dialog>
    <div class="common-layout">
        <el-container>
            <el-header style="padding: 0px 0px;"><common-header /></el-header>
            <el-main class="main"><router-view></router-view></el-main>
        </el-container>
    </div>
</template>
<script setup>
import CommonHeader from '@/components/CommonHeader.vue';
import useUserStore from '@/stores/useUserStore'
import { ref , onMounted} from 'vue'
import { ElMessage } from 'element-plus'
import { JosnGet } from "@/api/josnget";
import { useRouter } from 'vue-router';

const router = useRouter();
const useUserstore = useUserStore();
const deviceStatus = ref('')
const inputData = ref('fe 02')
const receivedData = ref('')
const configData = ref(null)
const MSG_LEN = 32
const isConnected = ref(false);

onMounted(async() => {
  const devices = await navigator.hid.getDevices();
    const bootloaderDevice = devices.find(device => 
      device.vendorId === 0x1234 && device.productId === 0x5678
    );
    console.log(devices);
    console.log("查找的数据是："+bootloaderDevice);
    
    if (bootloaderDevice) {
      useUserstore.hidDevice = bootloaderDevice;
      router.push('/'+'seting')
      useUserstore.showFirmwareDialog = true
    }
});

// 设备连接函数
const connectDevice = async () => {
  try {
    isConnected.value = true;
    deviceStatus.value = "正在请求设备..."
    const devices = await navigator.hid.requestDevice({
        filters: [{ usagePage: 65376, usage: 97 },{ usagePage: 0xda10, usage: 0x18 },{ vendorId: 0x1234, productId: 0x5679 }]
    })
    if (devices.length === 0) {
      deviceStatus.value = "未选择任何设备"
      return
    }
    useUserstore.hidDevice = devices[0]
    useUserstore.name = useUserstore.hidDevice.productName;
    deviceStatus.value = `正在连接设备: ${useUserstore.hidDevice.productName}...`
    if(!useUserstore.hidDevice.opened){
        await useUserstore.hidDevice.open()
    }   
    deviceStatus.value = `已连接设备: ${useUserstore.hidDevice.productName}`
    useUserstore.hidDevice.addEventListener("inputreport", event => {
        const data = new Uint8Array(event.data.buffer)
        logReceivedData(data)
    })
    await sleep1Seconds();
    const hexString = inputData.value.trim()
    const hexArray = hexString.split(/\s+/)
    const uint8Array = new Uint8Array(32)
    for (let i = 0; i < 32; i++) {
      if (i < hexArray.length) {
        uint8Array[i] = parseInt(hexArray[i], 16)
      } else {
        uint8Array[i] = 0
      }
    }
    await useUserstore.hidDevice.sendReport(0x0, uint8Array)
    await sleep1Seconds();
    await fetchConfig();
    await sleep1Seconds();
    await sendSpecificCommand();
    await sleep1Seconds();
    await fetchConfig();
    if (useUserstore.keyboard) {
         ElMessage.success('设备连接成功');
         useUserstore.init = false;
         useUserstore.isConnecting = false;
    } else {
        throw new Error("键盘配置数据获取失败");
    }
  } catch (error) {
    console.error("键盘连接失败：", error);
    ElMessage.error(`连接失败: ${error.message || "未知错误"}`);
  } finally {
    isConnected.value = false;
  }
};

const fetchConfig = async () => {
  configData.value = null
  deviceStatus.value = "正在获取配置..."
  try {
    const sizeCmd = new Uint8Array([0xFE, 0x01])
    await useUserstore.hidDevice.sendReport(0x0, sizeCmd)
    const sizeData = await waitForDeviceResponse(1000)
    if (!sizeData || sizeData.length < 4) {
      throw new Error("获取大小失败：无效的响应")
    }
    const sz = new DataView(sizeData.buffer).getUint32(0, true)
    let payload = new Uint8Array(0)
    let block = 0
    let remaining = sz
    while (remaining > 0) {
      const blockCmd = new Uint8Array([0xFE, 0x02, block & 0xFF])
      await useUserstore.hidDevice.sendReport(0x0, blockCmd)
      const packet = await waitForDeviceResponse(1000)
      if (!packet) {
        throw new Error(`获取数据块 ${block} 失败：超时`)
      }
      const chunk = packet.slice(0, Math.min(remaining, MSG_LEN))
      payload = new Uint8Array([...payload, ...chunk])
      remaining -= chunk.length
      block++
      deviceStatus.value = `接收中... (${sz - remaining}/${sz} 字节)`
    }
    if (payload.length > 0) {
      try {
        const properties = new Uint8Array(5);
        properties.set(payload.subarray(0, 5));
        const lc = (properties[0] >> 4) & 0x0F;
        const lp = (properties[0] >> 2) & 0x03;
        const pb = properties[0] & 0x03;
        if (lc > 8 || lp > 4 || pb > 4) {
          console.warn("检测到非标准属性，尝试使用默认值修正");
          properties[0] = 0x03;
        }
        const payloadArray = Array.from(payload);
        const result = await JosnGet(payloadArray);
        useUserstore.keyboard = result.data
      } catch (e) {
        configData.value = { error: "解析JSON失败", raw: Array.from(payload) }
        ElMessage.warning("配置获取成功但解析失败")
      }
    }
  } catch (error) {
    console.error("获取配置失败:", error)
    ElMessage.error(`获取配置失败: ${error.message}`)
    deviceStatus.value = `获取配置失败: ${error.message}`
  }
}

const logReceivedData = (data) => {
  const hexString = Array.from(data)
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join(' ')
  const newLog = `${new Date().toLocaleTimeString()}: ${hexString}\n${receivedData.value}`
  receivedData.value = newLog.slice(0, 500)
}

const sendSpecificCommand = async () => {
  try {
    const command = new Uint8Array(32);
    command[0] = 0x11; 
    await useUserstore.hidDevice.sendReport(0x0, command);
    const response = await waitForSpecificResponse(1000);
    if (response && response.length >= 2 && response[0] === 0x11) {
      useUserstore.maxtier = response[1];
    }
  } catch (error) {
    console.error("发送特定命令失败:", error);
  }
};

const waitForDeviceResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("设备响应超时"))
    }, timeout)

    const handler = (event) => {
      clearTimeout(timer)
      useUserstore.hidDevice.removeEventListener("inputreport", handler)
      resolve(new Uint8Array(event.data.buffer))
    }
    useUserstore.hidDevice.addEventListener("inputreport", handler)
  })
}


const waitForSpecificResponse = (timeout) => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("响应超时"));
      useUserstore.hidDevice.removeEventListener("inputreport", handler);
    }, timeout);
    const handler = (event) => {
      const data = new Uint8Array(event.data.buffer);
      // 检查是否是期望的响应 (第一个字节为0x11)
      if (data.length > 0 && data[0] === 0x11) {
        clearTimeout(timer);
        resolve(data);
        useUserstore.hidDevice.removeEventListener("inputreport", handler);
      }
    };
    useUserstore.hidDevice.addEventListener("inputreport", handler);
  });
};


function sleep1Seconds() {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve();
    }, 100);
  });
}

</script>

<style scoped lang="less">
.common-layout{
    height: 100%;
    width: 100%;
}
.main{
    border-top: 3px solid #fdfdfd;
    margin-top: 20px;
    width: 100%;
    background-color: #3a3232;
}



.settings-container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
  background-color: #f5f7fa;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.settings-header {
  margin-bottom: 20px;
  text-align: center;
}

.settings-header h2 {
  color: #303133;
  font-size: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.settings-header i {
  margin-right: 10px;
  font-size: 28px;
}

.settings-main {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.setting-card {
  border-radius: 8px;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.1);
}

.card-header {
  display: flex;
  align-items: center;
  font-weight: bold;
  font-size: 16px;
}

.card-header i {
  margin-right: 8px;
  font-size: 18px;
}

.setting-item {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.setting-item .label {
  min-width: 100px;
  margin-right: 10px;
  color: #606266;
}

.settings-footer {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
}

.el-select {
  flex: 1;
  min-width: 200px;
  margin-right: 10px;
}

.el-slider {
  flex: 1;
  min-width: 200px;
}

@media (max-width: 768px) {
  .settings-main {
    grid-template-columns: 1fr;
  }

  .setting-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .setting-item .label {
    margin-bottom: 8px;
  }

  .el-select,
  .el-slider {
    width: 100%;
    margin-right: 0;
    margin-bottom: 10px;
  }
}
</style>