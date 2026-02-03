import express from 'express'
import { createProxyMiddleware , responseInterceptor } from 'http-proxy-middleware'
import { load } from 'cheerio';
const app = express();

const exampleProxy = createProxyMiddleware({
  target: 'https://www.wikipedia.org/', // target host with the same base path
  changeOrigin: true, // needed for virtual hosted sites
  selfHandleResponse: true, // res.end() will be called internally by responseInterceptor()
  on: {
    proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {

      const $ = load(responseBuffer); 
      $('a').each((index, element) => {
        const href = $(element).attr('href');
        if (href) {
          // 상대 경로(/wiki/...)를 절대 경로로 만듭니다.
          if (href.startsWith('/')) {
            $(element).attr('href', `${req.protocol}://${req.get('host')}${href}`);
          }
          // 위키백과 외부 링크는 그대로 둡니다.
        }
      });
      $('head').append('<script>alert("hi");</script>');
      return $.html();

      // log original request and proxied request info
      const exchange = `[DEBUG] ${req.method} ${req.path} -> ${proxyRes.req.protocol}//${proxyRes.req.host}${proxyRes.req.path} [${proxyRes.statusCode}]`;
      console.log(exchange); // [DEBUG] GET / -> http://www.example.com [200]

      // log complete response
      const response = responseBuffer.toString('utf8');
      // console.log(response); // log response body

      return responseBuffer;
    }) , 
    error(err){
      console.log(err)
    }
    
  }
})

const gracefulShutdown = (signal) => {
  server.close(() => {
    console.log('모든 연결 종료함'); 
    process.exit(0)
  })
}

process.on('SIGINT' , gracefulShutdown)
process.on('SIGTERM' , gracefulShutdown)
// mount `exampleProxy` in web server
app.use('/api', exampleProxy);
const port = 3000;
const server = app.listen(port , () => {
    console.log(`http://localhost:${port} 에서 실행 중`)
})