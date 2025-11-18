const SERVICE_ID = window.__SERVICE_ID__;
const ORDERS = window.__ORDERS__ || [];

const $list = document.getElementById('list');
const $detail = document.getElementById('detail');
const $actions = document.getElementById('actions');

const $searchInput    = document.getElementById('search-input');
const $statusFilter = document.getElementById('status-filter');
const $refreshBtn    = document.getElementById('refresh-btn');

const fmt = new Intl.NumberFormat('ko-KR');
const KRW = v => `₩${fmt.format(v || 0)}`;

function statusText(s) {
    switch (s) {
      case 'pending':   return '대기';
      case 'cooking':   return '조리중';
      case 'ready':     return '조리완료';
      case 'reject': return '거절';
      case 'canceled': return '취소';
      default:                 
      return s || '';
    }
}

let selectedId = null;

function renderList() {
    if (!$list) return;

    const term = ($searchInput?.value || '').trim().toLowerCase();
    const status = $statusFilter?.value || 'all';

    const filtered = ORDERS.filter(o => {
        if (status !== 'all' && o.status !== status) return false;

        if (!term) return true;

        const menus = (o.order_item || []).map(it => it.menu.name || '').join(' ');
        const text =
            String(o.displayOrderNo || o.order_id) + ' ' +
            (o.customer_name || '') + ' ' +
            menus;

        return text.toLowerCase().includes(term);
    });

    if (filtered.length === 0) {
        $list.innerHTML = `<p class="muted">조건에 맞는 주문이 없습니다.</p>`;
        $detail.innerHTML = `<p class="muted">좌측에서 주문을 선택하세요.</p>`;
        $actions.innerHTML = '';
        return;
    }

    $list.innerHTML = filtered.map(o => {
        const items = o.order_item || [];
        let total = 0;
        items.forEach(it => {
            const p = it.price_at_order || 0;
            const c = it.count || 0;
            total += p * c;
        });

        const t = o.created_at ? new Date(o.created_at).toLocaleTimeString('ko-KR', { hour:'2-digit', minute:'2-digit' }): '';

        return `
            <article class="order-card" data-id="${o.order_id}">
                <div class="order-no">#${o.display_id}</div>
                <div class="badge badge--${o.status || 'pending'}">${statusText(o.status)}</div>
                <div class="price">${KRW(total)}</div>
                <div class="time">${t}</div>
            </article>
        `;
    }).join('');

    const still = filtered.find(o => String(o.order_id) === String(selectedId));
    renderDetail(still ? still.order_id : filtered[0].order_id);
}

function renderDetail(orderId) {
    const o = ORDERS.find(x => String(x.order_id) === String(orderId));
    if (!o || !$detail) return;

    selectedId = String(orderId);

    // 카드 선택 표시
    [...$list.querySelectorAll('.order-card')].forEach(card => {
        card.classList.toggle('order-card--active', card.dataset.id === selectedId);
    });

    const items = o.order_item || [];
    let total = 0;
    const itemsHtml = items.map(it => {
        const p = it.price_at_order || 0;
        const c = it.count || 0;
        const sub = p * c;
        total += sub;
        return `
            <div class="item">
                <div class="item__row">
                    <span>${it.menu.name}</span>
                    <span>x${c}</span>
                </div>
                <div class="item__row muted">
                    단가 ${KRW(p)} · 소계 ${KRW(sub)}
                </div>
            </div>
        `;
    }).join('');

    const createdAt = o.created_at
        ? new Date(o.created_at).toLocaleString('ko-KR')
        : '';

    $detail.innerHTML = `
        <div class="kv"><div class="k">주문번호</div><div class="v">#${o.displayOrderNo || o.order_id}</div></div>
        <div class="kv"><div class="k">상태</div><div class="v">${statusText(o.status)}</div></div>
        <div class="kv"><div class="k">시간</div><div class="v">${createdAt}</div></div>
        <div class="line"></div>
        <div class="items">
            ${itemsHtml || '<p class="muted">주문 항목이 없습니다.</p>'}
        </div>
        <div class="line"></div>
        <div class="kv"><div class="k">합계</div><div class="v">${KRW(total)}</div></div>
    `;

    if ($actions) {
        $actions.innerHTML = `
            <form method="post", action="/order">
                <input type="hidden" name="order_id" value="${o.order_id}">
                <input type="hidden" name="service_id" value="${SERVICE_ID}">
                <button type="submit" class="btn ok" name="action" value="accept">수락(조리 시작)</button>
                <button type="submit" class="btn" name="action" value="complete">완료(조리 완료)</button>
                <button type="submit" class="btn warn" name="action" value="reject">거절</button>
            </form>
            `;
    }
}

// 이벤트 바인딩
$list?.addEventListener('click', e => {
    const card = e.target.closest('.order-card');
    if (!card) return;
    renderDetail(card.dataset.id);
});

$searchInput?.addEventListener('input', renderList);
$statusFilter?.addEventListener('change', renderList);
$refreshBtn?.addEventListener('click', () => location.reload());

// 첫 렌더
if (ORDERS.length > 0) renderList();
