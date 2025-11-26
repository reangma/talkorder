const express = require('express');
const router = express.Router();
const {Database} = require('../../src/db');
const config = require('../../src/config');
const {encoding} = require("../../src/encoding");


router.get('/', async (req, res) => {
    res.render('signup', { message: null, error: null });
});   
router.post('/', async (req, res) => {
    const db = new Database();
    const coder = new encoding();
    const { id, store_name, bot_id, password } = req.body;

    if (!id || !store_name || !bot_id || !password) {
        return res
            .status(400)
            .render('signup', { message: null, error: '필수 항목을 모두 입력해주세요.' });
    }

    try {
        await db.insertData('service', {
            id,
            name: store_name,
            bot_id,
            password:await coder.encode(password),
            created_at: new Date().toISOString()
        });
        return res.render('signup', { message: '가입/저장되었습니다.', error: null });
    } catch (err) {
        console.error('[signup] service 삽입 오류:', err);
        let friendly = '저장 중 오류가 발생했습니다.';
        let statusCode = 500;
        if (err.code === '23505') {
            friendly = '이미 등록된 봇 ID입니다. 다른 값을 사용해주세요.';
            statusCode = 400;
        }
        if (err.code === '23502') {
            friendly = '필수 컬럼이 비어 있습니다. 입력값을 확인해주세요.';
            statusCode = 400;
        }
        return res
            .status(statusCode)
            .render('signup', { message: null, error: friendly });
    }
});

module.exports = router;
