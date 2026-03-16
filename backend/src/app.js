require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');
const routes  = require('./routes/index');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api', routes);

app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date() }));
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`⚾  Baseball API running on http://localhost:${PORT}`);
});
