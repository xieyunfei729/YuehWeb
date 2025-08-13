<template>
    <div class="common-layout">
        <el-container>
            <el-header style="padding: 0px 0px;"><common-header /></el-header>
            <el-main class="main"><router-view></router-view></el-main>
        </el-container>
    </div>

</template>
<script setup>
import CommonHeader from '@/components/CommonHeader.vue';

</script>

<style scoped lang="less">
.common-layout{
    height: 100%;
    width: 100%;
}
.main{
    border-top: 3px solid #fdfdfd;
    margin-top: 30px;
    width: 100%;
    height: 87vh;
    background-color: #3a3232;
}
</style>