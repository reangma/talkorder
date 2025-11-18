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

    // [수정] 1) N+1 문제를 해결하기 위해 JOIN을 사용한 단일 쿼리
    const { data: orders, error } = await supa
      .from('order') // 1. "order" 테이블에서 시작
      .select(`
            display_id, 
            order_id, 
            status, 
            created_at, 
            total_price,
            
            order_item (
              count,
              price_at_order,
              
              menu (
                name 
              )
            )
        `) // 2. ⬅️ "order_item"을 타고, 그 안의 "menu" 테이블의 "name"까지 중첩 조회
      .eq('service_id', serviceId)
      // (가게 사장님은 '완료/취소'된 주문은 볼 필요가 없다고 가정)
      .in('status', ['pending', 'confirmed']) // ⬅️ 'pending'과 'confirmed' 상태인 주문만
      .order('created_at', { ascending: true }); // ⬅️ 오래된 주문(먼저 들어온 주문)부터
    
    if (error) throw error;

    // [수정] 2) for 루프가 더 이상 필요 없습니다.
    // 'orders' 변수 자체가 이미 아래와 같은 "중첩된" 구조입니다.
    // [
    //   { 
    //     display_id: '2025111801', 
    //     order_item: [
    //       { count: 2, menu: { name: '아메리카노' } },
    //       { count: 1, menu: { name: '크루아상' } }
    //     ]
    //   }, ...
    // ]

    // [수정] 3) 'order.ejs'로 렌더 (경로 및 변수명 수정)
    console.log(orders);
    res.render('order', { // ⬅️ '../view/order'가 아닌 'order'
      serviceId,
      orders: orders || [], // ⬅️ 'ordersWithItems'가 아닌 'orders'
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
