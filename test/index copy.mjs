import express from 'express'
import { createProxyMiddleware , responseInterceptor } from 'http-proxy-middleware'

const app = express();

const exampleProxy = createProxyMiddleware({
  target: 'https://www.wikipedia.org/', // target host with the same base path
  changeOrigin: true, // needed for virtual hosted sites
  selfHandleResponse: true, // res.end() will be called internally by responseInterceptor()
  on: {
    proxyRes: responseInterceptor(async (responseBuffer, proxyRes, req, res) => {
      // log original request and proxied request info
      const exchange = `[DEBUG] ${req.method} ${req.path} -> ${proxyRes.req.protocol}//${proxyRes.req.host}${proxyRes.req.path} [${proxyRes.statusCode}]`;
      console.log(exchange); // [DEBUG] GET / -> http://www.example.com [200]

      // log complete response
      const response = responseBuffer.toString('utf8');
      // console.log(response); // log response body

      return responseBuffer;
    })
  }
})

// mount `exampleProxy` in web server
app.use('/api', exampleProxy);
const port = 3000;
app.listen(port , () => {
    console.log(`http://localhost:${port} 에서 실행 중`)
})