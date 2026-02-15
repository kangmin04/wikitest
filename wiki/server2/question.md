프로토콜의 전환 (The Upgrade)

질문: WebSocket은 처음에 HTTP로 시작했다가 어떻게 TCP 소켓으로 변하는가?

답의 방향: HTTP 헤더의 Upgrade: websocket과 101 Switching Protocols 응답의 메커니즘을 뜯어보세요. 왜 TCP 포트(80 또는 443)를 그대로 공유할 수 있는지 공부하게 됩니다.

② 상태 유지 (Stateful vs Stateless)

질문: HTTP는 요청이 끝나면 연결을 끊는데(Stateless), WebSocket은 어떻게 연결을 유지(Keep-alive)하는가?

답의 방향: TCP 수준에서 **Heartbeat(Ping/Pong)**가 왜 필요한지, 만약 관객의 네트워크가 잠시 끊겼을 때 TCP의 Retransmission이 마술 앱의 실시간성에 어떤 영향을 줄지 고민해 보세요.

③ 프록시와 보안 (Scraping & Injection)

질문: 현재 위키피디아의 HTML을 긁어와서 track.js를 주입하고 있는데, 만약 위키피디아가 CSP(Content Security Policy) 헤더를 빡빡하게 설정했다면 어떻게 될까?

답의 방향: 브라우저의 보안 정책이 인라인 스크립트나 외부 서버로의 데이터 전송을 막을 때, 질문자님의 프록시 서버에서 헤더를 어떻게 변조(Strip)해야 마술이 성사될지 연구해 보세요. (이것이 보안 엔지니어링의 시작입니다.)

④ 데이터 직렬화 (Serialization)

질문: 지금은 JSON.stringify를 쓰지만, 만약 마술사가 아주 열악한 네트워크 환경에 있다면?

답의 방향: JSON보다 더 가벼운 바이너리 포맷(예: Protocol Buffers)을 TCP 스트림에 실어 보내는 것이 왜 효율적인지, 패킷의 크기가 작아지면 TCP 세그먼트 수준에서 어떤 이득이 있는지 파고들어 보세요.