import express from 'express';

const app = express();
const port = 3001;

app.get('/*', (req, res) => {
  res.send('Hello from App 1 (API Server on port 3001)');
});

app.listen(port, () => {
  console.log(`App 1 listening at http://localhost:${port}`);
});
