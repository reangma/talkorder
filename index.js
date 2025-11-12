const express = require('express');
const app = express();
const port = 3000; // 서버가 실행될 포트
const {Database} = require('./src/db');
const {AI} = require('./src/ai');
const config = require('./src/config');
const path = require('path');


app.use(express.json());
app.use(express.json()); 
app.use(express.urlencoded({extended:true}));
// Static files
app.use(express.static(path.join(__dirname, 'public')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));


// Routes
// app.use('/', require('./web/routes/order'));
app.use('/api', require('./api/routes/api'));

app.listen(port, "0.0.0.0", () => {
    console.log(`Demo server running → http://localhost:${port}`);
});