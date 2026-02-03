// ES 모듈 방식으로 모든 라이브러리를 가져옵니다.
import express from 'express';
import { createProxyMiddleware, responseInterceptor } from 'http-proxy-middleware';
import {load} from 'cheerio';
import http from 'http'; // server.close()를 위해 http 모듈을 직접 사용합니다.

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- 1단계: API 엔드포인트 분리 --- 
const apiRouter = express.Router();
apiRouter.post('/log', (req, res) => {
  console.log('✅ 추적 로그 수신:', req.body);
  res.status(200).json({ message: 'Log received' });
});
app.use('/api', apiRouter);

const target = 'https://ko.wikipedia.org';

const proxyOptions = {
  target: target,
  changeOrigin: true,
  selfHandleResponse: true,
  on: {
    error: (err, req, res) => {
      console.error('프록시 에러 발생:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
      }
      res.end('프록시 서버에서 에러가 발생했습니다.');
    },
    proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
      delete proxyRes.headers['content-security-policy'];
      const isHtml = (proxyRes.headers['content-type'] || '').includes('text/html');
      let code = 123456;
      if (isHtml) {
        try {
          const $ = load(responseBuffer);

          $('a[href^="http"]').attr('target', '_blank');

          const trackingScript = `<script>
(function() {
  const sessionCode = '${code}';
  const logEndpoint = '/api/log';
  let lastScrollPosition = 0;
  let scrollTimeout = null;

  function sendLog(type, data) {
    try {
      fetch(logEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: sessionCode, type: type, data: data })
      }).catch(err => console.debug('Log failed:', err));
    } catch (e) {
      console.debug('Log error:', e);
    }
  }

  // ============== ✨ 문제 해결 포인트 ✨ ==============
  function trackSearch() {
    const searchForm = document.querySelector('#searchform');
    
    if (searchForm) {
      searchForm.addEventListener('submit', function(e) {
        // 1. 원래 폼 제출 기능을 막습니다. (리다이렉트 방지)
        e.preventDefault();

        const searchInput = this.querySelector('input[name="search"]');
        if (searchInput && searchInput.value) {
          console.log('🚀 검색 감지! 서버로 전송:', searchInput.value);
          sendLog('search', {
            search_term: searchInput.value,
            timestamp: new Date().toISOString()
          });

          // 2. 리다이렉트 없는 검색 결과 페이지로 직접 이동시킵니다.
          const searchUrl = '/wiki/특수:검색/' + encodeURIComponent(searchInput.value);
          window.location.href = searchUrl;
        }
      });
    } else {
        console.log('추적 스크립트: 검색 폼(#searchform)을 찾지 못했습니다.');
    }
  }
  // ===============================================

  function trackScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrollPercentage = scrollHeight > 0 ? (scrollTop / scrollHeight * 100).toFixed(2) : 0;

    if (Math.abs(scrollTop - lastScrollPosition) > 100) {
      lastScrollPosition = scrollTop;
      
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        sendLog('scroll', {
          scroll_position: scrollTop,
          scroll_percentage: parseFloat(scrollPercentage),
          timestamp: new Date().toISOString()
        });
      }, 500);
    }
  }

  function trackPageView() {
    const pageTitle = document.querySelector('h1.firstHeading') || document.querySelector('h1') || document.querySelector('title');
    if (pageTitle) {
      const title = pageTitle.textContent || pageTitle.innerText || '';
      const contentDiv = document.querySelector('#mw-content-text') || document.querySelector('.mw-parser-output') || document.querySelector('main');
      let content = '';
      if (contentDiv) {
        const paragraphs = contentDiv.querySelectorAll('p');
        content = Array.from(paragraphs).slice(0, 10).map(p => p.textContent).join(' ').substring(0, 5000);
      }
      sendLog('page_view', {
        page_title: title.trim(),
        page_url: window.location.href,
        content: content,
        timestamp: new Date().toISOString()
      });
    }
  }

  function init() {
    try {
      console.log('🕵️‍♂️ 추적 스크립트 초기화 완료. 이제 모든 사용자 행동을 감시합니다.');
      trackSearch();
      trackPageView();
      window.addEventListener('scroll', trackScroll, { passive: true });
      
      document.addEventListener('click', function(e) {
        const link = e.target.closest('a');
        if (link && link.href) {
          sendLog('click', {
            click_target: link.textContent.substring(0, 100),
            click_url: link.href,
            timestamp: new Date().toISOString()
          });
        }
      });
    } catch (e) {
      console.debug('Tracking init error:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
</script>`;
          $('body').append(trackingScript);
         
          return $.html();
        } catch (error) {
          console.error('HTML 처리 중 에러:', error);
          return responseBuffer;
        }
      }
      return responseBuffer;
    }),
  },
  logLevel: 'info',
};

const wikipediaProxy = createProxyMiddleware(proxyOptions);
app.use('/', wikipediaProxy);

const port = process.env.PORT || 3000;
const server = http.createServer(app);

const gracefulShutdown = (signal) => {
  console.log(`
${signal} 신호를 수신했습니다. 서버를 종료합니다.`);
  server.close(() => {
    console.log('모든 연결을 성공적으로 종료했습니다.');
    process.exit(0);
  });
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

server.on('error', (error) => {
  if (error.syscall !== 'listen') throw error;
  switch (error.code) {
    case 'EACCES':
      console.error(`Port ${port} requires elevated privileges`);
      process.exit(1);
      break;
    case 'EADDRINUSE':
      console.error(`Port ${port} is already in use. 기다렸다가 다시 시도해주세요.`);
      process.exit(1);
      break;
    default:
      throw error;
  }
});

server.listen(port, () => {
  console.log(`ESM 프록시 서버가 http://localhost:${port} 에서 실행 중입니다.`);
  console.log(`이제 http://localhost:${port}/wiki/Node.js 로 접속해보세요.`);
});
