import express from 'express'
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

// Long-Polling을 위한 엔드포인트
app.get('/api/session/longpoll/:code', (req, res) => {
    const { code } = req.params;
    const lastModifiedClient = new Date(req.query.lastModified || 0);

    const SERVER_TIMEOUT = 10000; // 10초 타임아웃

    const timeoutId = setTimeout(() => {
        if (!res.headersSent) {
            res.status(204).end(); // 204 No Content: 변경 없음
        }
    }, SERVER_TIMEOUT);

    const checkForChanges = () => {
        const session = sessions[code];
        if (!session) {
            clearTimeout(timeoutId);
            if (!res.headersSent) {
               return res.status(404).json({ success: false, message: 'Session not found' });
            }
            return;
        }

        // 서버 데이터의 수정 시각이 클라이언트가 가진 시각보다 최신인지 확인
        if (session.lastModified > lastModifiedClient) {
            clearTimeout(timeoutId);
            if (!res.headersSent) { //res.headersent - 보내졌는지 아닌지를 나타내는 boolean값
               res.json({ success: true, session });
            }
        } else {
            // 변경이 없으면 200ms 후에 다시 체크 (서버 부하 감소)
            setTimeout(checkForChanges, 200);
        }
    };

    checkForChanges();
});

app.post('/api/session/:code/update', (req, res) => {
    const { code } = req.params;
    const session = sessions[code];
    if (session) {
        session.search_term = req.body.search_term;
        session.lastModified = new Date(); // **가장 중요**: lastModified 갱신
        console.log(`[${code}] 세션 업데이트됨. 새 검색어:`, session.search_term);
        res.json({ success: true, session });
    } else {
        res.status(404).json({ success: false, message: 'Session not found' });
    }
});

app.post('/api/session/create' , (req,res) => {
    const code = generateCode(); 
    sessions[code] = {
        code : code , 
        createAt : new Date() , 
        lastModified : new Date() ,
        search_term : null , 
        page_title : null , 
        interactions : []
    }
    res.json({
        success : true , 
        code : code ,
    })
})

app.get('/api/session' , (req,res) => {
    res.send(sessions)
})

app.get('/api/session/:code' , (req,res) => {
    const code = req.params.code; 
    if(sessions[code]){
        if(sessions[code].search_term !== null){

            res.json({
                success : true , 
                session : sessions[code]
            })
        }else{
            res.json({
                success:true , 
                message : 'no search detected'
            })
        }
    }else{
        res.status(404).json({
            success : false , 
            error : 'NO SESSESION'
        })
    }
})
// app.post('/api/log', (req, res) => {
//     const { code, type, data } = req.body;
    
//     if (!sessions[code]) {
//       return res.status(404).json({ success: false });
//     }

//     sessions[code].interactions.push({
//       type: type,
//       data: data,
//       timestamp: new Date()
//     });
    
//     // 검색어 업데이트
//     if (type === 'search' && data.search_term) {
//       sessions[code].search_term = data.search_term;
//     }
    
//     // console.log(`[${code}] ${type}:`, data);
    
//     res.json({ success: true });
//   });

app.listen(port , () => {
    console.log(`서버 실행: http://localhost:${port}`);
})


