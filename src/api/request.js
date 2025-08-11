// import useUserStore from '@/stores/useUserStore'
import axios from 'axios'
import { ElMessage } from 'element-plus'

axios.defaults.headers['Content-Type'] = 'application/json;charset=utf-8'

const request  = axios.create({  
  baseURL: import.meta.env.VITE_APP_SERVER_IP,
  timeout: 10 * 1000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 2.请求拦截器
request.interceptors.request.use(config => {
  // const useStore = useUserStore();
  //   if(useStore.token){
  //       config.headers['Authorization'] = useStore.token;
  //   }
    if (!(config.data instanceof FormData)) {
      config.data = JSON.stringify(config.data);
    }
    if (config.isFileUpload) { // 文件上传特殊处理
      config.headers['Content-Type'] = 'multipart/form-data'
    }
    // console.log(config);
    
    return config
}, error => {
    // ElMessage.error("服务器异常")
    Promise.reject(error)
})
 
// 3.响应拦截器
request.interceptors.response.use(response => {
  // if(response.data.code !== 200 ){
  //   if(response.data.code !== 210 && response.data.type !== 'application/octet-stream'){      
  //     ElMessage.error(response.data.msg);
  //   }
  // }
  // if(response.data.code === 401){
  //   localStorage.setItem('remember', false);
  //   window.location.href = "/login"
  // }
  return response
}, error => {
  if (error && error.response) {
        switch (error.response.status) {
            case 400:
              error.message = '错误请求'
              break;
            case 401:
              error.message = '未授权，请重新登录'
              break;
            case 403:
              error.message = '拒绝访问'
              break;
            case 404:
              error.message = '请求错误,未找到该资源'
              // window.location.href = "/#/homes"
              break;
            case 405:
              error.message = '请求方法未允许'
              break;
            case 408:
              error.message = '请求超时'
              break;
            case 500:
              error.message = '服务器端出错'
              break;
            case 501:
              error.message = '网络未实现'
              break;
            case 502:
              error.message = '网络错误'
              break;
            case 503:
              error.message = '服务不可用'
              break;
            case 504:
              error.message = '网络超时'
              break;
            case 505:
              error.message = 'http版本不支持该请求'
              break;
            default:
              error.message = `连接错误${error.response.status}`
    }
  } else {
    if (JSON.stringify(error).includes('timeout')) {
      // ElMessage.error('服务器响应超时，请刷新当前页')
    }
    // error.message = '连接服务器失败'
  }
  ElMessage.error(error.message)
  return Promise.resolve(error.response)
})
//4.导入文件
export default request 