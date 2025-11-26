const express = require('express');
const app = express();
const port = 3000; // 서버가 실행될 포트
//const {Database} = require('./src/db');
const {AI} = require('./src/ai');
const config = require('./src/config');
const path = require('path');

let supaPromise = null;
// Supabase 클라이언트 생성 (한 번만 만들고 재사용)
async function getSupabase() {
  if (!supaPromise) {
    supaPromise = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(config.SUPABASE_URL, config.SUPABASE_KEY)
    );
  }
  return supaPromise;
}


app.use(express.json()); 
app.use(express.urlencoded({extended:true}));
// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/web', express.static(path.join(__dirname, 'web', 'public')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname,'web','view'));

// Routesx
app.use('/', require('./web/routes/order'));
app.use('/order', require('./web/routes/order'));
app.use('/api',require('./api/routes/api'));
app.use('/store', require('./web/routes/store'));
app.use('/signup', require('./web/routes/signup'));
app.use('/login', require('./web/routes/login'));
//app.use('/api', require('./api/routes/api'));

app.get('/', (req, res) => {
  res.redirect('/order?service_id=10000');
});

app.listen(port, "0.0.0.0", () => {
    console.log(`Demo server running → http://localhost:${port}`);
});
