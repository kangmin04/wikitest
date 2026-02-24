import express from 'express';

const app = express();
const port = 3002;

app.get('/*', (req, res) => {
  res.send('Hello from App 2 (Microservice on port 3002)');
});

app.listen(port, () => {
  console.log(`App 2 listening at http://localhost:${port}`);
});
