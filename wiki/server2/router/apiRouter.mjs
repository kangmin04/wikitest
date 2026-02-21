// import { Router } from "express";

// export const createApiRouter = (sessions) => {
//   const router = Router();

//   router.get('/api/sessions', (req, res) => {
//     res.json(sessions);
//   });

//   router.get('/api/session/:code', (req, res) => {
//     const { code } = req.params;
//     const session = sessions[code];
//     if (session) {
//       res.json(session);
//     } else {
//       res.status(404).json({ message: 'Session not found' });
//     }
//   });

//   // Long-Polling을 위한 엔드포인트
//  router.get('/api/session/longpoll/:code', (req, res) => {
//   const { code } = req.params;
//   const lastModifiedClient = new Date(req.query.lastModified || 0);

//   const SERVER_TIMEOUT = 10000; // 10초 타임아웃

//   const timeoutId = setTimeout(() => {
//       if (!res.headersSent) {
//           res.status(204).end(); // 204 No Content: 변경 없음
//       }
//   }, SERVER_TIMEOUT);

//   const checkForChanges = () => {
//       const session = sessions[code];
//       if (!session) {
//           clearTimeout(timeoutId);
//           if (!res.headersSent) {
//              return res.status(404).json({ success: false, message: 'Session not found' });
//           }
//           return;
//       }

//       // 서버 데이터의 수정 시각이 클라이언트가 가진 시각보다 최신인지 확인
//       if (session.lastModified > lastModifiedClient) {
//           clearTimeout(timeoutId);
//           if (!res.headersSent) { //res.headersent - 보내졌는지 아닌지를 나타내는 boolean값
//              res.json({ success: true, session });
//           }
//       } else {
//           // 변경이 없으면 200ms 후에 다시 체크 (서버 부하 감소)
//           setTimeout(checkForChanges, 200);
//       }
//   };

//   checkForChanges();
// });

// router.post('/api/session/:code/update', (req, res) => {
//   const { code } = req.params;
//   const session = sessions[code];
//   if (session) {
//       session.search_term = req.body.search_term;
//       session.lastModified = new Date(); // **가장 중요**: lastModified 갱신
//       console.log(`[${code}] 세션 업데이트됨. 새 검색어:`, session.search_term);
//       res.json({ success: true, session });
//   } else {
//       res.status(404).json({ success: false, message: 'Session not found' });
//   }
// });
//   return router;
// };
