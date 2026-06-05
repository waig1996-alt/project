require('dotenv').config();
require('./ensure-uploads');
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`TaskFlow server running on port ${PORT}`);
});
