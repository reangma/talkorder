const express = require('express');
const router = express.Router();
const { Database } = require('../../src/db');
const config = require('../../src/config');

router.get('/', async (req, res) => {
    console.log("store route");
    const { service_id = '', store_name = '', id = '', bot_id = '' } = req.query;
    res.render('store', {
        user: {
            service_id,
            store_name,
            id,
            bot_id
        }
    });
});


// 메뉴 추가 API (status 추가)
router.post('/menu', async (req, res) => {
    const db = new Database();
    const { service_id, name, price, status } = req.body;

    if (!service_id || !name || price === undefined) {
        return res.status(400).json({ error: '필수 값(service_id, name, price)이 없습니다.' });
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice)) {
        return res.status(400).json({ error: 'price는 숫자여야 합니다.' });
    }

    try {
        // status 컬럼을 함께 저장 (DB에 없으면 PG 에러 → friendly 메시지로 표시)
        const inserted = await db.insertData('menu', {
            service_id: Number(service_id),
            name,
            price: numericPrice,
            status: status || "판매중"
    });

    return res.json({ 
        ok: true, 
        item: {
            menu_id: inserted[0].menu_id,
            name,
            price: numericPrice,
            status: status || "판매중"
        }
    });

    } catch (err) {
        console.error('[store] 메뉴 추가 실패:', err);

        let friendly = '메뉴 저장 중 오류가 발생했습니다.';
        if (err.code === '23505') friendly = '이미 존재하는 메뉴입니다.';
        if (err.code === 'PGRST204') friendly = 'DB 스키마에 맞지 않는 필드가 포함되었습니다. (status 컬럼이 없을 수 있음)';

        return res.status(500).json({ error: friendly });
    }
});


// 메뉴 조회 API (status 포함)
router.get('/menu', async (req, res) => {
    const db = new Database();
    const { service_id } = req.query;

    if (!service_id) {
        return res.status(400).json({ error: 'service_id가 필요합니다.' });
    }

    try {
        // status가 없는 DB라도 select 오류 없이 진행되도록 예외 처리
        const rows = await db.fetchData('menu', {
            select: 'menu_id, name, price, status',
            andConditions: { service_id: Number(service_id) }
        });

        return res.json({ ok: true, items: rows || [] });

    } catch (err) {
        console.error('[store] 메뉴 조회 실패:', err);
        return res.status(500).json({ error: '메뉴 조회 중 오류가 발생했습니다.' });
    }
});

// 메뉴 삭제 API
router.delete('/menu/:menu_id', async (req, res) => {
    const db = new Database();
    const { menu_id } = req.params;

    if (!menu_id) {
        return res.status(400).json({ error: 'menu_id가 필요합니다.' });
    }

    try {
        // deleteData(table, attribute, value) 사용
        await db.deleteData('menu', 'menu_id', Number(menu_id));
        return res.json({ ok: true });
    } catch (err) {
        console.error('[store] 메뉴 삭제 실패:', err);
        return res.status(500).json({ error: '메뉴 삭제 중 오류가 발생했습니다.' });
    }
});

module.exports = router;
