import express from 'express'
import {join} from 'node:path'
import axios, { Axios } from 'axios';
import {load} from 'cheerio'
// import {} from 'body-parser'
import {readFileSync} from 'node:fs'
const app = express(); 

const port = 3000; 
app.use(express.json())

const sessions = {}; 
let trackScript = ''; 
const trackScriptPath = join('/home/user/wikitest/wiki', 'views', 'track.js');
try{
  trackScript = readFileSync(trackScriptPath , 'utf-8'); 
  console.log('script read! ')
}catch(err){
  console.log(err); 
}
  
app.get('/proxy/:code' , async (req,res) => {
    try{
        const code = req.params.code ;
        console.log('code :' , code)
        const response = await axios.get('https://www.wikipedia.org/' , {
            headers: {
                'User-Agent' : 'Mozilla/5.0'
            }
        }) 
        // console.debug(response)
        let html = response.data ; 
        const $ = load(html); 
        
        $('a').each((_i , elem) => {
        const href = $(elem).attr('href'); 
        if(href){   
                $(elem).attr('href' , `/proxy/${code}&page=${href}`)
                // console.log($(test).attr().href)
            }
        })

        html = $.html()
        /*replace는 return을 함... 이걸 반환했어야함./  */
        const modifiedScript =  trackScript.replace('SESSION_CODE_PLACEHOLDER', code) //우선은 1111111로 세팅
        html = html.replace('</body>', modifiedScript + '</body>');

        res.send(html); 
    }catch(err){
        console.error(err); 
        res.status(500).send('ERROR'); 
    }
})


function generateCode(){
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

app.get('/' , async (req,res) => {
    res.sendFile(join('/home/user/wikitest/wiki' , 'views' ,  'index.html'))
})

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

app.get('/api/log' , (req,res) => {
    let body;
    req.on('data' , (data) => {
        body+=data
    })
    req.on('end' , () => {
        res.send(body)
    })
})

app.listen(port , () => {
    console.log(`서버 실행: http://localhost:${port}`);
})

