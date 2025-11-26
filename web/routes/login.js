const express = require('express');
const router = express.Router();
const { Database } = require('../../src/db');
const {encoding} = require("../../src/encoding");

router.get('/', (req, res) => {
  res.render('login', { message: null, error: null });
});

router.post('/', async (req, res) => {
  const db = new Database();
  const coder = new encoding();
  const { id, password } = req.body;
  if (!id || !password) {
    return res
      .status(400)
      .render('login', { message: null, error: '아이디와 비밀번호를 입력하세요.' });
  }

  try {
    // service 테이블에 가입된 계정으로 로그인 검증
    const rows = await db.fetchData('service', {
      select: 'service_id, name, bot_id, id, password',
      andConditions: { id},
    });
    checkPs = await coder.check(rows[0].password, password);
    console.log(checkPs)
    if (!rows || rows.length === 0) {
      return res
        .status(401)
        .render('login', { message: null, error: '아이디 또는 비밀번호가 올바르지 않습니다.' });
    }
    else if(!checkPs){
      return res
        .status(401)
        .render('login', { message: null, error: '아이디 또는 비밀번호가 올바르지 않습니다.' });
    }

    // 로그인 성공 시 스토어 관리 페이지로 이동 (간단한 쿼리 파라미터 전달)
    const user = rows[0];
    const qs = new URLSearchParams({
      service_id: user.service_id,
      store_name: user.name || '',
      id: user.id || '',
      bot_id: user.bot_id || '',
    }).toString();

    return res.redirect(`/store?${qs}`);
  } catch (err) {
    console.error('[login] Supabase 조회 오류:', err);
    return res
      .status(500)
      .render('login', { message: null, error: '로그인 처리 중 오류가 발생했습니다.' });
  }
});

module.exports = router;
