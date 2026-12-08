/**
 * RentHub - Rental Application & Documents Upload Script
 * 11-апта функционалы
 */

document.addEventListener('DOMContentLoaded', () => {
    const rentalForm = document.getElementById('rentalApplicationForm');

    if (rentalForm) {
        rentalForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const submitBtn = this.querySelector('button[type="submit"]');
            const formData = new FormData(this);

            try {
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = 'Жіберілуде...';
                }

                const response = await fetch('/api/applications', {
                    method: 'POST',
                    body: formData
                });

                const result = await response.json();

                if (response.ok && result.success) {
                    alert('Өтінім сәтті жіберілді! / Application submitted successfully!');
                    this.reset();
                    
                    if (typeof closeApplicationModal === 'function') {
                        closeApplicationModal();
                    }
                } else {
                    alert('Қате орын алды: ' + (result.message || result.error || 'Белгісіз қате'));
                }
            } catch (err) {
                console.error('Fetch error:', err);
                alert('Сервермен байланыста қате пайда болды.');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Submit Application';
                }
            }
        });
    }
});