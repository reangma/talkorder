const express = require('express');
const app = express();
const port = 3000; // 서버가 실행될 포트
const {Database} = require('../src/db');
const {AI} = require('../src/ai');
const config = require('./config');

app.use