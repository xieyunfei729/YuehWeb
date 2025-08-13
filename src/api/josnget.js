import request from './request.js'

export const JosnGet = (data) => {
    return request.post('/josn/get', data)
}

