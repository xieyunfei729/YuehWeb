<template>
  <div class="notfound-bg">
    <div class="notfound-container">
      <img class="party-logo" src="@/assets/logo.png" alt="党徽" />
      <div class="notfound-title">404</div>
      <div class="notfound-desc">很抱歉，您访问的页面不存在</div>
      <el-button type="danger" class="back-btn" @click="goHome">返回首页</el-button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
const goHome = () => {
  router.push('/home')
}
</script>

<style scoped>
.notfound-bg {
  min-height: 100vh;
  background: linear-gradient(135deg, #b22222 0%, #ffd700 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}
.notfound-container {
  background: #fff;
  padding: 48px 36px 36px 36px;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(178,34,34,0.18), 0 2px 8px #ffd70044;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 320px;
}
.party-logo {
  width: 80px;
  height: 80px;
  border-radius: 30%;
  background: #fff;
  border: 2px solid #ffd700;
  object-fit: contain;
  margin-bottom: 18px;
  box-shadow: 0 2px 8px #ffd70055;
  padding: 10px;
}
.notfound-title {
  font-size: 64px;
  font-weight: bold;
  color: #b22222;
  letter-spacing: 6px;
  margin-bottom: 12px;
  text-shadow: 0 2px 8px #ffd70033;
}
.notfound-desc {
  font-size: 20px;
  color: #b22222;
  margin-bottom: 32px;
  text-align: center;
}
.back-btn {
  width: 160px;
  font-size: 18px;
  border-radius: 24px;
  background: linear-gradient(90deg, #b22222 60%, #ffd700 100%);
  color: #fff;
  border: none;
  box-shadow: 0 2px 12px #b2222244;
  transition: background 0.3s;
}
.back-btn:hover {
  background: linear-gradient(90deg, #ff4d4f 60%, #ffd700 100%);
  color: #fff;
}
</style>