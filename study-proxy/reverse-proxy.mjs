
import http from 'http';
import httpProxy from 'http-proxy';

// 1. 백엔드 서버들의 주소 목록
const servers = [
    { host: 'localhost', port: 8001 },
    { host: 'localhost', port: 8002 },
];

let currentServerIndex = 0;

// 2. 프록시 서버 생성
const proxy = httpProxy.createProxyServer({});

// 3. 리버스 프록시 로직을 담은 메인 서버 생성
const reverseProxyServer = http.createServer((req, res) => {
    if (req.url === '/favicon.ico') { //req.url은 한번 새로고침에 / , /favicon을 요청함. 그렇기에 http server은 두번씩 발생해서 마치 로드 밸런싱이 안되는거처럼 작동함. 
        res.writeHead(204, { 'Content-Type': 'image/x-icon' });
        res.end();
        return; // 여기서 함수 실행 종료
    }
    // 라운드 로빈 방식으로 다음 서버를 선택
    const target = servers[currentServerIndex];
    currentServerIndex = (currentServerIndex + 1) % servers.length;

    console.log(`Request is being proxied to: http://${target.host}:${target.port}`);

    // 선택된 백엔드 서버로 요청을 전달 (프록시 역할 수행)
    proxy.web(req, res, { target: `http://${target.host}:${target.port}` }, (err) => {
        // 프록시 과정에서 에러가 발생하면 처리
        console.error('Proxy error:', err);
        res.writeHead(502, { 'Content-Type': 'text/plain' });
        res.end('Bad Gateway: The proxy server could not handle the request.');
    });
});

const proxyPort = 8000;
reverseProxyServer.listen(proxyPort, () => {
    console.log(`Reverse proxy server listening on http://localhost:${proxyPort}`);
});

// --- 테스트용 백엔드 서버 2개 생성 ---

// 백엔드 서버 1
const backendServer1 = http.createServer((req, res) => {
    res.writeHead(200, { 
        'Content-Type': 'text/plain',
        'Cache-Control': 'no-cache' // 캐시 비활성화
    });
    res.end('Response from Backend Server 1 (Port 8001)');
});
backendServer1.listen(8001, () => {
    console.log('Backend server 1 listening on http://localhost:8001');
});

// 백엔드 서버 2
const backendServer2 = http.createServer((req, res) => {
    res.writeHead(200, { 
        'Content-Type': 'text/plain',
        'Cache-Control': 'no-cache' // 캐시 비활성화
    });
    res.end('Response from Backend Server 2 (Port 8002)');
});
backendServer2.listen(8002, () => {
    console.log('Backend server 2 listening on http://localhost:8002');
});
