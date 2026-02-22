import http from 'http';

const server = http.createServer((req, res) => {
    // 프록시에 요청을 보낸 원본 클라이언트의 IP 주소
    const clientIp = req.socket.remoteAddress;
   
    // 클라이언트가 보낸 원본 헤더를 복사
    const originalHeaders = { ...req.headers };

    let proxyType = 'Unknown';
    let headersToSend = {};
    let explanation = '';

    // 1. 투명 프록시 (Transparent Proxy)
    if (req.url === '/transparent') {
        proxyType = 'Transparent Proxy';
        explanation = '프록시 서버의 존재를 알리고(Via), 클라이언트의 원본 IP도 전달(X-Forwarded-For)합니다.';
        
        headersToSend = {
            ...originalHeaders,
            'Via': '1.1 my-transparent-proxy', // 프록시임을 알림
            'X-Forwarded-For': clientIp,      // 클라이언트 IP 전달
        };

    // 2. 익명 프록시 (Anonymous Proxy)
    } else if (req.url === '/anonymous') {
        proxyType = 'Anonymous Proxy';
        explanation = '프록시 서버의 존재는 알리지만(Via), 클라이언트의 원본 IP는 숨깁니다.';

        headersToSend = {
            ...originalHeaders,
            'Via': '1.1 my-anonymous-proxy', // 프록시임을 알림
        };
        // 클라이언트 IP를 전달할 수 있는 헤더를 삭제
        delete headersToSend['x-forwarded-for'];

    // 3. 고도 익명 프록시 (High-Anonymity / Elite Proxy)
    } else if (req.url === '/elite') {
        proxyType = 'High-Anonymity (Elite) Proxy';
        explanation = '프록시 서버라는 사실과 클라이언트 IP를 모두 숨겨, 마치 일반 클라이언트인 것처럼 요청합니다.';

        headersToSend = {
            ...originalHeaders,
        };
        // 프록시 관련 헤더와 IP 관련 헤더를 모두 삭제
        delete headersToSend['via'];
        delete headersToSend['x-forwarded-for'];

    } else {
        // 기본 페이지 안내
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(`
            <h1>프록시 유형별 헤더 예제</h1>
            <p>아래 경로 중 하나에 접속하여 헤더가 어떻게 변경되는지 확인하세요:</p>
            <ul>
                <li><a href="/transparent">투명 프록시 (/transparent)</a></li>
                <li><a href="/anonymous">익명 프록시 (/anonymous)</a></li>
                <li><a href="/elite">고도 익명 프록시 (/elite)</a></li>
            </ul>
        `);
        return;
    }
    
    // 'host' 헤더는 프록시가 목적지 서버에 맞춰 새로 생성하므로 보통 삭제됩니다.
    delete headersToSend['host'];

    // --- 결과를 JSON으로 응답 ---
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
        "요청한 프록시 유형": proxyType,
        "설명": explanation,
        "당신의 원본 IP": clientIp,
        "목적지 서버로 전송될 헤더": headersToSend,
    }, null, 2));
});

const port = 3000;
server.listen(port, () => {
    console.log(`서버가 http://localhost:${port} 에서 실행 중입니다.`);
    console.log('브라우저에서 접속하여 각 경로를 테스트해보세요.');
});
