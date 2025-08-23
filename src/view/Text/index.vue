<template>
  <div class="container">
    <div class="u-container">
        <div class="u-shape"></div>
      <!-- 连接线：Q到Z -->
        <!-- <div class="connection-line q-z-line"></div> -->
        <div class="connection-line z-d-line"></div>
        <!-- <div class="connection-line q-x-line"></div> -->
        <!-- <div class="connection-line q-d-line"></div> -->
      <!-- <div class="u-shape"></div> -->
      <div 
        class="point q-point" 
        :class="{ selected: clickState.firstClick === 'q' || clickState.secondClick === 'q' }" 
        @click="handlePointClick('q')"
      >
        Q
      </div>
      <div 
        class="point x-point" 
        :class="{ selected: clickState.firstClick === 'x' || clickState.secondClick === 'x' }" 
        @click="handlePointClick('x')"
      >
        X
      </div>
      <div 
        class="point z-point" 
        :class="{ selected: clickState.firstClick === 'z' || clickState.secondClick === 'z' }" 
        @click="handlePointClick('z')"
      >
        Z
      </div>
      <div 
        class="point d-point" 
        :class="{ selected: clickState.firstClick === 'd' || clickState.secondClick === 'd' }" 
        @click="handlePointClick('d')"
      >
        D
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';

const connectionStatus = ref('请点击两个点创建连接（先点起点两次，再点终点）');
const clickState = reactive({
  firstClick: null,
  secondClick: null,
  waitingForSecond: false,
  waitingForTarget: false
});


const handlePointClick = (pointKey) => {
  // 保持原有的点击逻辑
};

</script>

<style scoped>
.container {
  max-width: 500px;
  height: 350px;
  background: white;
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.15);
  padding: 10px;
  box-sizing: border-box;
  margin: 0 auto;
}

.u-container {
  position: relative;
  height: 300px;
  width: 100%;
}

.u-shape {
  position: absolute;
  top: 50%;
  left: 30%;
  transform: translate(-50%, -50%);
  width: 40%;
  height: 70%;
  border: 60px solid #cccccc;
  border-top: none;
  border-radius: 0 0 200px 200px;
  z-index: 1; /* 底层：确保点在它之上 */
}


/* 连接线样式 */
.connection-line {
  position: absolute;
  background-color: #333; /* 实线颜色 */
  transform-origin: left center; /* 旋转基点 */
  z-index: 50; /* 位于形状之上，点之下 */
}

/* Q到Z的连接线 */
.q-z-line {
  background: #7495e2; 
  top: 10%; 
  left: 10%;
  width: 60px; /* 线长60px */
  height: 120px; /* 线粗 */
  border-radius: 50px;
}


.z-d-line {
  position: absolute;
  /* 基础定位：对齐Z点 */
  bottom: 30%;
  left: 10%;
  
  /* 关键：通过宽扁矩形+超大圆角实现弯曲 */
  width: 220px; /* 线的总长度（含直线和弯曲部分） */
  height: 60px; /* 线的粗细 */
  background: #e84c93;
  
  /* 右侧设置超大圆角，形成半圆弯曲 */
  /* 圆角半径=线粗的一半（30px）+ 弯曲半径（100px） */
  border-radius: 30px 130px 130px 30px;
  
  /* 旋转角度：让线条向右上方弯曲（根据需要调整） */
  transform: rotate(45deg);
  
  /* 调整旋转原点，使弯曲围绕Z点展开 */
  transform-origin: left center;
  
  z-index: 50;
}



/* Q到X的连接线 */
.q-x-line {
  background: #7495e2; 
  top: 10%; 
  left: 10%;
  width: 220px; /* 线长（根据两点距离调整） */
  height: 60px; 
  border-radius: 50px;
  transform: rotate(45deg); /* 旋转角度指向D点 */
}

/* Q到D的连接线 */
.q-d-line {
  position: absolute;
  background: transparent;
  z-index: 50; /* 保持层级 */
}


/* 仅保留：Point（交互点）样式 */
.point {
  position: absolute;
  width: 65px;
  height: 65px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  font-size: 20px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
  transition: transform 0.3s, box-shadow 0.3s;
  cursor: pointer;
  z-index: 100;
}

.point:hover {
  transform: scale(1.05);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
}
.point.selected {
  transform: scale(1.2);
  box-shadow: 0 0 25px rgba(0, 0, 0, 0.4);
}

.q-point { background: #4e7ae4; top: 10%; left: 10%; }
.x-point { background: #2ecc71; top: 10%; right: 50%; }
.z-point { background: #e84c93; bottom: 30%; left: 10%; }
.d-point { background: #f5c542; bottom: 30%; right: 50%; }
</style>
