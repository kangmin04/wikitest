/*
    가장 기본적인 형태의 오픈 프록시는 사용자가 요청한 URL의 웹 페이지를 대신 가져와서 보여주는 '웹 프록시
*/

import express from 'express'
import axios from 'axios';
import * as cheerio from 'cheerio'

const app = express();
const port = 3000;

// URL을 인코딩/디코딩하는 간단한 헬퍼
const encodeUrl = (url) => Buffer.from(url).toString('base64');
const decodeUrl = (encodedUrl) => Buffer.from(encodedUrl, 'base64').toString('ascii');

app.use(express.urlencoded({ extended: true }));

// 루트 페이지 - 프록시를 사용할 주소 입력 폼
app.get('/', (req, res) => {
    res.send(`
        <h1>My Open Proxy</h1>
        <form action="/proxy" method="GET">
            <input type="text" name="url" size="50" placeholder="https://example.com" required>
            <button type="submit">Go</button>
        </form>
    `);
});

// 프록시 메인 로직
app.get('/proxy', async (req, res) => {
    let targetUrl = req.query.url;

    // Base64로 인코딩된 URL이 들어올 경우 디코딩
    if (req.query.encoded) {
        targetUrl = decodeUrl(targetUrl);
    }
    
    if (!targetUrl) {
        return res.status(400).send('<h1>Error: URL is required.</h1>');
    }

    // URL 형식이 맞는지 확인하고, 프로토콜이 없으면 추가
    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
        targetUrl = 'https://' + targetUrl;
    }

    try {
        const response = await axios.get(targetUrl, {
            // 서버에서 브라우저처럼 보이도록 User-Agent 설정
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            // 리다이렉션을 직접 처리하지 않음
            maxRedirects: 0,
            validateStatus: status => status < 400 // 3xx 리다이렉션도 응답으로 받기 위함
        });
        
        const contentType = response.headers['content-type'];
        const targetUrlObj = new URL(targetUrl);

        // HTML인 경우에만 링크를 수정
        if (contentType && contentType.includes('text/html')) {
            const $ = cheerio.load(response.data);

            // 모든 링크(a, link, script, img 등)의 주소를 프록시 서버를 통하도록 수정
            $('a, link, script, img').each((i, element) => {
                const el = $(element);
                const attributes = ['href', 'src'];
                
                attributes.forEach(attr => {
                    let link = el.attr(attr);
                    if (link) {
                        // 절대 경로, 상대 경로, 프로토콜 없는 경로 모두 처리
                        const absoluteUrl = new URL(link, targetUrlObj.href).href;
                        // 수정된 URL을 다시 base64로 인코딩하여 /proxy 엔드포인트로 전달
                        el.attr(attr, `/proxy?url=${encodeUrl(absoluteUrl)}&encoded=true`);
                    }
                });
            });

            res.send($.html());
        } else {
            // HTML이 아닌 경우(이미지, CSS, JS 파일 등) 그대로 전달
            res.send(response.data);
        }

    } catch (error) {
        console.error(error.message);
        res.status(500).send(`<h1>Error fetching the URL: ${targetUrl}</h1><p>${error.message}</p>`);
    }
});

app.listen(port, () => {
    console.log(`Open proxy server listening at http://localhost:${port}`);
});
