// web/routes/order.js
const express = require('express');
const router = express.Router();
const config = require('../../src/config.json');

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

// GET /order?service_id=10000
router.get('/order', async (req, res) => {
  const serviceIdRaw = req.query.service_id;
  const serviceId = serviceIdRaw ? parseInt(serviceIdRaw, 10) : NaN;

  if (!serviceId || Number.isNaN(serviceId)) {
    return res
      .status(400)
      .send('service_id가 필요합니다. 예: /order?service_id=10000');
  }

  try {
    const supa = await getSupabase();

    // 1) 주문 목록 가져오기
    const { data: orders, error } = await supa
      .from('order')
      .select('order_id, service_id, status, created_at')
      .eq('service_id', serviceId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    // 2) 날짜별 일일 주문번호 생성 + 주문 아이템 붙이기
    const counterByDate = {}; // { '20251113': 1, 2, ... }
    const ordersWithItems = [];

    for (const o of orders || []) {
      const d = new Date(o.created_at);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateKey = `${y}${m}${day}`;
      const seq =
        (counterByDate[dateKey] = (counterByDate[dateKey] || 0) + 1);

      const displayOrderNo = `${dateKey}${String(seq).padStart(2, '0')}`; // 2025111301

      // 주문 아이템 조회
      const { data: items, error: itemErr } = await supa
        .from('order_item')
        .select('menu_name, count, price_at_order')
        .eq('order_id', o.order_id);

      if (itemErr) throw itemErr;

      ordersWithItems.push({
        ...o,
        displayOrderNo,
        items: items || [],
      });
    }

    // order.ejs 로 렌더 (네가 가지고 있는 기존 템플릿 그대로 사용 가능)
    res.render('order', {
      serviceId,
      orders: ordersWithItems,
    });
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .send('주문 목록을 불러오지 못했습니다: ' + e.message);
  }
});

// ===== 주문 상태 변경 공통 함수 =====
async function updateOrderStatus(req, res, newStatus) {
  const serviceIdRaw = req.query.service_id;
  const serviceId = serviceIdRaw ? parseInt(serviceIdRaw, 10) : NaN;
  const orderId = req.params.id;

  if (!serviceId || Number.isNaN(serviceId)) {
    return res.status(400).send('service_id가 필요합니다.');
  }

  try {
    const supa = await getSupabase();

    const { error } = await supa
      .from('order')
      .update({ status: newStatus })
      .eq('order_id', orderId)
      .eq('service_id', serviceId);

    if (error) throw error;

    // 상태 변경 후 다시 /order 로
    res.redirect(`/order?service_id=${serviceId}`);
  } catch (e) {
    console.error(e);
    res
      .status(500)
      .send('주문 상태를 변경하지 못했습니다: ' + e.message);
  }
}

// 조리 수락
router.get('/order/:id/accept', (req, res) =>
  updateOrderStatus(req, res, 'cooking'),
);

// 조리 완료
router.get('/order/:id/complete', (req, res) =>
  updateOrderStatus(req, res, 'ready'),
);

// 주문 거절
router.get('/order/:id/reject', (req, res) =>
  updateOrderStatus(req, res, 'declined'),
);

// DB 헬스체크
router.get('/health/db', async (req, res) => {
  try {
    const supa = await getSupabase();
    const { data, error } = await supa
      .from('order')
      .select('order_id')
      .limit(1);

  if (error) throw error;
    res.json({ ok: true, sample: data });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

module.exports = router;
