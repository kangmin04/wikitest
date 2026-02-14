import express from 'express'
// import {join} from 'node:path'
// import {readFileSync} from 'node:fs'
// import axios, { Axios } from 'axios';
import indexpageRouter from './router/indexpageRouter.mjs'
import proxyRouter from './router/proxyRouter.mjs'
// import {apiRouter} from './router/apiRouter.mjs'

const app = express(); 
const port = 3000; 

app.use(express.json())

app.use('/' , indexpageRouter) //sessionpage router
app.use('/proxy' , proxyRouter)
// app.use('/api' , apiRouter) ; 

const sessions = {}; 

function generateCode(){
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

app.post('/api/session/create' , (req,res) => {
    const code = generateCode(); 
    sessions[code] = {
        code : code , 
        createAt : new Date() , 
        search_term : null , 
        page_title : null , 
        interactions : []
    }

    console.log('새 세션 생성:' , code)

    res.json({
        success : true , 
        code : code
    })
} 
)
app.get('/api/session' , (req,res) => {
    res.send(sessions)
})

app.get('/api/session/:code' , (req,res) => {
    const code = req.params.code; 
    if(sessions[code]){
        res.json({
            success : true , 
            session : sessions[code]
        })
    }else{
        res.status(404).json({
            success : false , 
            error : 'NO SESSESION'
        })
    }
})
app.post('/api/log', (req, res) => {
    const { code, type, data } = req.body;
    
    if (!sessions[code]) {
      return res.status(404).json({ success: false });
    }

    sessions[code].interactions.push({
      type: type,
      data: data,
      timestamp: new Date()
    });
    
    // 검색어 업데이트
    if (type === 'search' && data.search_term) {
      sessions[code].search_term = data.search_term;
    }
    
    // console.log(`[${code}] ${type}:`, data);
    
    res.json({ success: true });
  });

app.listen(port , () => {
    console.log(`서버 실행: http://localhost:${port}`);
})

