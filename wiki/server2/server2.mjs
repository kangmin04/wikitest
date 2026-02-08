import express from 'express'
import {join} from 'node:path'
import axios, { Axios } from 'axios';
import {load} from 'cheerio'

const app = express(); 

const port = 3000; 
app.use(express.json())

const sessions = {}; 

/*
    proxy구현
    /proxy?code=12345667로 받아옴. 
     'https://ko.wikipedia.org/wiki/Main_Page'; 다음 주소로 get 후 html로 
     cheerio에 load. 
     a 링크에 대해서 주소 가져옴. 반복돌리면서 /wiki/서울 형식을 /proxy?code=12345667&page=/wiki/서울 형식
     추적 스크립트 
*/

app.get('/proxy' , async (req,res) => {
    try{
        const code = req.query.code ; 
        console.log(code)
        const response = await axios.get('https://www.wikipedia.org/' , {
            headers: {
                'User-Agent' : 'Mozilla/5.0'
            }
        }) 
        let html = response.data ; 
        const $ = load(html); 
        
        $('a').each((i , elem) => {
        const href = $(elem).attr('href'); 
        if(href){   
                $(elem).attr('href' , `/proxy?code=${code}&page=${href}`)
                // console.log($(test).attr().href)
            }
        })
        const trackScript = `
            <script>
        const sessionCode = '${code}';
        
        // 검색 폼 감지
        const searchForm = document.getElementById('searchInput');
        const button = document.querySelector('.pure-button')
        if (searchForm) {
          button.addEventListener('click', function(e) {
            const input = searchForm.value
            console.log('input:' , input)
            alert('검색어:' , input)
            
              console.log('검색어:', input);
              
              // 서버에 전송
              fetch('/api/log', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  code: sessionCode,
                  type: 'search',
                  data: { search_term: input}
                })
              });
            
          });
        }
        
        // 스크롤 추적
        let lastScroll = 0;
        window.addEventListener('scroll', function() {
          const scrollPos = window.pageYOffset;
          const scrollPercent = (scrollPos / document.body.scrollHeight * 100).toFixed(1);
          
          if (Math.abs(scrollPos - lastScroll) > 200) {
            console.log('스크롤:', scrollPercent + '%');
            lastScroll = scrollPos;
            
            fetch('/api/log', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                code: sessionCode,
                type: 'scroll',
                data: { position: scrollPos, percent: scrollPercent }
              })
            });
          }
        });
      </script>
        `;

        html = $.html()
        html = html.replace('</body>', trackScript + '</body>');

        res.send(html); 
    }catch(err){
        console.error('프록시 ERROR'); 
        res.status(500).send('ERROR'); 
    }
})




function generateCode(){
    return Math.floor(1000000 + Math.random() * 9000000).toString();
}

app.get('/' , (req,res) => {
    res.sendFile(join('/home/user/wikitest/wiki' , 'views' ,  'index.html'))
})

app.get('/api/session' , (req,res) => {
    res.send(sessions)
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

