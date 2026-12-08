let currentTxCode = '';

document.addEventListener('DOMContentLoaded', loadTransactions);

async function loadTransactions() {
    const res = await fetch('/api/payments/history');
    const data = await res.json();
    const container = document.getElementById('transactions-list');
    container.innerHTML = '';

    data.forEach(tx => {
        let actionButtons = '';
        
        if (tx.status === 'Pending' || tx.status === 'Failed') {
            actionButtons = `<button class="btn btn-pay" onclick="openPaymentModal('${tx.code}', '${tx.amount}')">Төлеу</button>`;
        } else if (tx.status === 'Paid') {
            actionButtons = `
                <a href="/receipt/${tx.code.replace('#', '')}" class="btn" style="background:#007bff; color:white; text-decoration:none;">Receipt (Чек)</a>
                <button class="btn btn-refund" onclick="requestRefund('${tx.code}')">Refund</button>
            `;
        }

        container.innerHTML += `
            <div class="tx-card">
                <div>
                    <strong>${tx.code}</strong> — ${tx.type}<br>
                    <small style="color:#666;">ID: ${tx.uuid}</small><br>
                    <small style="color:#888;">${tx.date}</small>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:18px; font-weight:bold; margin-bottom:5px;">${tx.amount}</div>
                    <span class="badge status-${tx.status}">${tx.status}</span>
                    <div style="margin-top:8px;">${actionButtons}</div>
                </div>
            </div>
        `;
    });
}

function openPaymentModal(code, amount) {
    currentTxCode = code;
    document.getElementById('modalTxCode').innerText = code;
    document.getElementById('modalTxAmount').innerText = amount;
    document.getElementById('mockPaymentModal').style.display = 'block';
}

function closeModal() {
    document.getElementById('mockPaymentModal').style.display = 'none';
}

async function submitMockPayment(result) {
    const res = await fetch('/api/payments/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_code: currentTxCode, result: result })
    });
    
    const data = await res.json();
    closeModal();

    if (res.ok) {
        alert('✅ ' + data.message);
        window.location.href = data.receipt_url; // Автоматты түрде Receipt бетіне өту
    } else {
        alert('❌ ' + data.message);
        loadTransactions();
    }
}

async function requestRefund(code) {
    if (!confirm(`${code} төлемін қайтаруға (Refund) сенімдісіз бе?`)) return;

    const res = await fetch('/api/payments/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_code: code })
    });

    if (res.ok) {
        alert('Қаражат қайтарылды (Refunded)');
        loadTransactions();
    }
}