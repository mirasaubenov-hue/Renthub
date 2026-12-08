let currentTxCode = '';

document.addEventListener('DOMContentLoaded', loadTransactions);

async function loadTransactions() {
    try {
        const res = await fetch('/api/payments/history');
        const data = await res.json();
        const container = document.getElementById('transactions-list');
        if (!container) return;
        
        container.innerHTML = '';

        if (!Array.isArray(data) || data.length === 0) {
            container.innerHTML = '<p style="text-align:center; color:#666; margin-top:20px;">Әзірге транзакциялар жоқ.</p>';
            return;
        }

        data.forEach(tx => {
            let actionButtons = '';
            
            if (tx.status === 'Pending' || tx.status === 'Failed') {
                actionButtons = `<button class="btn btn-pay" onclick="openPaymentModal('${tx.code}', '${tx.amount}')">Төлеу</button>`;
            } else if (tx.status === 'Paid') {
                actionButtons = `
                    <a href="/receipt/${tx.code.replace('#', '')}" class="btn" style="background:#007bff; color:white; text-decoration:none; margin-right:5px; padding:6px 10px; border-radius:4px;">Receipt (Чек)</a>
                    <button class="btn btn-refund" onclick="requestRefund('${tx.code}')">Refund</button>
                `;
            } else if (tx.status === 'Refunded') {
                actionButtons = `<span style="color: gray; font-weight: bold;">Қайтарылды (Refunded)</span>`;
            }

            container.innerHTML += `
                <div class="tx-card" style="border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; background: #fafafa;">
                    <div>
                        <strong>${tx.code}</strong> — ${tx.type}<br>
                        <small style="color:#666;">ID: ${tx.uuid}</small><br>
                        <small style="color:#888;">${tx.date}</small>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-size:18px; font-weight:bold; margin-bottom:5px;">${tx.amount}</div>
                        <span class="badge status-${tx.status}" style="padding:4px 8px; border-radius:4px; font-size:12px; font-weight:bold;">${tx.status}</span>
                        <div style="margin-top:8px;">${actionButtons}</div>
                    </div>
                </div>
            `;
        });
    } catch (err) {
        console.error("Транзакцияларды жүктеу қатесі:", err);
    }
}

function openPaymentModal(code, amount) {
    currentTxCode = code;
    document.getElementById('modalTxCode').innerText = code;
    document.getElementById('modalTxAmount').innerText = amount;
    document.getElementById('mockPaymentModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('mockPaymentModal').style.display = 'none';
}

async function submitMockPayment(result) {
    try {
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
    } catch (err) {
        console.error("Төлемді өңдеу қатесі:", err);
    }
}

async function requestRefund(code) {
    if (!confirm(`${code} төлемін қайтаруға (Refund) сенімдісіз бе?`)) return;

    try {
        const res = await fetch('/api/payments/refund', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transaction_code: code })
        });

        if (res.ok) {
            alert('Қаражат қайтарылды (Refunded)');
            loadTransactions();
        } else {
            const data = await res.json();
            alert('Қате: ' + data.message);
        }
    } catch (err) {
        console.error("Қайтару қатесі:", err);
    }
}