
            document.addEventListener('DOMContentLoaded', function () {
                const menuToggle = document.getElementById('menu-toggle');
                const navOverlay = document.getElementById('navOverlay');
                const sideBarContent = document.getElementById('side-bar-content');
                if (menuToggle && navOverlay) {
                    menuToggle.addEventListener('click', function (e) {
                        e.stopPropagation();
                        navOverlay.classList.add('active');
                        document.body.style.overflow = 'hidden';
                    });
                }
                if (navOverlay) {
                    navOverlay.addEventListener('click', function (e) {
                        if (e.target === navOverlay) {
                            navOverlay.classList.remove('active');
                            document.body.style.overflow = '';
                        }
                    });
                }
                document.addEventListener('keydown', function (e) {
                    if (e.key === 'Escape' && navOverlay && navOverlay.classList.contains('active')) {
                        navOverlay.classList.remove('active');
                        document.body.style.overflow = '';
                    }
                });
                const navLinksMobile = document.querySelectorAll('#nav-links-mobile a');
                navLinksMobile.forEach(link => {
                    link.addEventListener('click', function () {
                        if (navOverlay) {
                            navOverlay.classList.remove('active');
                            document.body.style.overflow = '';
                        }
                    });
                });
            });
        
;

// CampusStay Outing Requests — standalone browser-storage implementation.
// Only this section is made functional; the original dashboard UI and SVG icons remain intact.
(function () {
    const STORAGE_KEY = 'campusstay_outing_requests_v1';
    const MAX_OUTING_HOURS = 24;
    const modal = document.getElementById('outingModal');
    const form = document.getElementById('outingForm');
    const tbody = document.querySelector('.outing-table tbody');
    const startInput = document.getElementById('outingStartDateInput');
    const periodInput = document.getElementById('outingPeriodInput');
    const msgDiv = document.getElementById('outingFormMsg');

    function localDateTimeValue(date) {
        const pad = n => String(n).padStart(2, '0');
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
            'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
    }
    function loadRequests() {
        try {
            const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            // Demo behaviour: requests saved earlier as pending also count as approved.
            return Array.isArray(value) ? value.map(r => r.status === 'pending'
                ? { ...r, status: 'approved', parentApproval: 'approved' } : r) : [];
        } catch (e) { return []; }
    }
    function saveRequests(requests) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    }
    function escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, ch => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[ch]);
    }
    function formatDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '-';
        return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    }
    function statusClass(status) {
        return String(status || 'pending').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    }
    function updateCounters(requests) {
        const total = requests.length;
        const pending = requests.filter(r => r.status === 'pending').length;
        const approved = requests.filter(r => r.status === 'approved').length;
        animateValue('totalOutingsValue', 0, total, 500);
        animateValue('pendingOutingsValue', 0, pending, 500);
        animateValue('approvedOutingsValue', 0, approved, 500);
    }
    function renderRequests() {
        const requests = loadRequests().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        updateCounters(requests);
        if (!requests.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#888;">No outing requests found.</td></tr>';
            return;
        }
        tbody.innerHTML = requests.map(req => {
            const status = statusClass(req.status);
            const parentStatus = statusClass(req.parentApproval || 'pending');
            const action = req.status === 'pending'
                ? `<button class="btn btn-primary btn-sm" type="button" data-action="details" data-id="${escapeHTML(req.id)}">Details</button> <button class="btn btn-danger btn-sm" type="button" data-action="cancel" data-id="${escapeHTML(req.id)}">Cancel</button>`
                : `<button class="btn btn-primary btn-sm" type="button" data-action="details" data-id="${escapeHTML(req.id)}">Details</button>`;
            return `<tr>
                <td>${escapeHTML(req.type || '-')}</td>
                <td>${escapeHTML(formatDate(req.startAt))}</td>
                <td>${escapeHTML(formatDate(req.endAt))}</td>
                <td>${escapeHTML(req.reason || '-')}</td>
                <td><span class="status-badge status-${status}">${escapeHTML((req.status || 'pending').replace(/^./, c => c.toUpperCase()))}</span></td>
                <td style="text-wrap:nowrap;"><span class="status-badge status-${parentStatus}">${escapeHTML((req.parentApproval || 'pending').replace(/^./, c => c.toUpperCase()))}</span></td>
                <td>${action}</td>
            </tr>`;
        }).join('');
    }
    function openModal() {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
        const now = new Date();
        startInput.min = localDateTimeValue(now);
        if (!startInput.value) startInput.value = localDateTimeValue(new Date(now.getTime() + 60 * 60 * 1000));
    }
    function closeModal() {
        const $type = window.jQuery && jQuery('#outingTypeInput');
        if ($type && $type.data('select2')) $type.select2('close');
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
    function showMessage(message, isError) {
        msgDiv.textContent = message;
        msgDiv.style.color = isError ? 'var(--danger)' : 'var(--success)';
    }
    function closeDetails() {
        const view = document.getElementById('outingDetailsView');
        if (!view) return;
        view.remove();
        document.querySelector('.outing-container:not(#outingDetailsView)').style.display = '';
        window.scrollTo(0, 0);
    }

    function addDetailsStyles() {
        if (document.getElementById('outingDetailsStyles')) return;
        const style = document.createElement('style');
        style.id = 'outingDetailsStyles';
        style.textContent = `
#outingDetailsView{max-width:1200px}
#outingDetailsView .outing-header>div:last-child{flex:0 0 auto}
#outingDetailsView .outing-id{color:var(--gray);font-size:var(--text-sm);overflow-wrap:anywhere}
#outingDetailsView .outing-status-badge{padding:.5rem 1rem;border-radius:20px;font-size:var(--text-sm);font-weight:600;text-transform:uppercase}
#outingDetailsView .outing-details-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--space-xl);margin-bottom:var(--space-xl)}
#outingDetailsView .outing-card{background:#fff;border:1px solid var(--border);border-radius:var(--border-radius);box-shadow:var(--shadow-sm);padding:var(--space-lg);margin-bottom:var(--space-xl)}
#outingDetailsView .card-title{font-size:var(--text-lg);font-weight:600;color:var(--primary);margin-bottom:var(--space-md)}
#outingDetailsView .student-info{display:flex;align-items:center;gap:var(--space-md);margin-bottom:var(--space-md)}
#outingDetailsView .student-avatar{width:48px;height:48px;border-radius:50%;background:var(--primary-light);color:var(--primary-dark);display:flex;align-items:center;justify-content:center;font-weight:600}
#outingDetailsView .detail-row{display:flex;gap:.5rem;margin-bottom:var(--space-md)}
#outingDetailsView .detail-label{width:120px;flex-shrink:0;color:var(--gray);font-size:var(--text-sm)}
#outingDetailsView .detail-value{flex:1;font-weight:500;overflow-wrap:anywhere}
#outingDetailsView .outing-reason{background:var(--primary-lighter);padding:var(--space-md);border-radius:6px;white-space:pre-line}
#outingDetailsView .timeline{border-left:2px solid var(--gray-light);padding-left:var(--space-lg);margin-left:6px}
#outingDetailsView .timeline-item{position:relative;margin-bottom:var(--space-md);border:1px solid var(--border);border-radius:6px;padding:var(--space-md)}
#outingDetailsView .timeline-item::before{content:'';position:absolute;left:-30px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--primary)}
#outingDetailsView small{display:block;color:var(--gray)}
@media(max-width:768px){#outingDetailsView .outing-details-grid{grid-template-columns:minmax(0,1fr);gap:0}
#outingDetailsView .outing-card{padding:1rem;margin-bottom:1rem}}`;
        document.head.appendChild(style);
    }

    function showDetails(id) {
        const req = loadRequests().find(r => r.id === id);
        if (!req) return;
        closeDetails();
        addDetailsStyles();

        const cap = s => String(s || 'pending').replace(/^./, c => c.toUpperCase());
        const row = (label, value) => `<div class="detail-row"><div class="detail-label">${label}</div><div class="detail-value">${escapeHTML(value || 'N/A')}</div></div>`;
        const event = (date, title, note) => `<div class="timeline-item"><small>${escapeHTML(formatDate(date))}</small><strong>${title}</strong><small>${note}</small></div>`;
        const name = document.querySelector('.user-name')?.textContent.trim() || 'Student';

        let timeline = event(req.createdAt, 'Requested', 'Outing request submitted');
        if (req.status === 'approved') timeline += event(req.createdAt, 'Approved', 'Approved automatically (demo)');
        if (req.status === 'cancelled') timeline += `<div class="timeline-item"><strong>Cancelled</strong></div>`;

        const list = document.querySelector('.outing-container');
        const view = document.createElement('div');
        view.id = 'outingDetailsView';
        view.className = 'outing-container';
        view.innerHTML = `
            <div class="outing-header">
                <div><h1>Outing Request Details</h1><div class="outing-id">ID: ${escapeHTML(req.id)}</div></div>
                <div><span class="outing-status-badge status-${statusClass(req.status)}">${escapeHTML(cap(req.status))}</span></div>
            </div>
            <div class="outing-details-grid">
                <div>
                    <div class="outing-card">
                        <div class="card-title">Student Information</div>
                        <div class="student-info">
                            <div class="student-avatar">${escapeHTML(name.charAt(0))}</div>
                            <strong>${escapeHTML(name)}</strong>
                        </div>
                        ${row('Student ID')}${row('Room')}${row('Block')}${row('Contact')}${row('Parent Contact')}
                    </div>
                    <div class="outing-card">
                        <div class="card-title">Outing Details</div>
                        ${row('Type', req.type)}
                        ${row('Duration', req.period + ' hour(s)')}
                        ${row('From', formatDate(req.startAt))}
                        ${row('To', formatDate(req.endAt))}
                        ${row('Requested On', formatDate(req.createdAt))}
                        ${row('Status Changed', req.status === 'approved' ? formatDate(req.createdAt) : '')}
                        ${row('Parent Approval', cap(req.parentApproval))}
                        <div class="detail-row"><div class="detail-label">Reason</div><div class="detail-value outing-reason">${escapeHTML(req.reason)}</div></div>
                    </div>
                </div>
                <div>
                    <div class="outing-card"><div class="card-title">Request Timeline</div><div class="timeline">${timeline}</div></div>
                    <div class="outing-card"><div class="card-title">Admin Notes</div><small style="text-align:center">No admin notes yet</small></div>
                </div>
            </div>
            <button type="button" class="btn btn-secondary" data-back>&larr; Back to Outings</button>`;
        view.querySelector('[data-back]').addEventListener('click', closeDetails);
        list.style.display = 'none';
        list.after(view);
        window.scrollTo(0, 0);
    }

    window.animateValue = function (id, start, end, duration, suffix = '') {
        const obj = document.getElementById(id);
        if (!obj) return;
        obj.textContent = String(end) + suffix;
    };

    document.getElementById('outing-request-btn').addEventListener('click', openModal);
    document.getElementById('closeOutingRequestModalBtn').addEventListener('click', closeModal);
    document.getElementById('cancelOutingRequestBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            closeModal();
            closeDetails();
        }
    });

    // form.reset() does not refresh the styled dropdown, so redraw it afterwards.
    form.addEventListener('reset', () => setTimeout(() => {
        if (window.jQuery) jQuery('#outingTypeInput').trigger('change.select2');
    }));

    periodInput.max = String(MAX_OUTING_HOURS);
    periodInput.setAttribute('inputmode', 'numeric');
    document.getElementById('maxOutingPeriodNote').textContent = `Maximum allowed outing period: ${MAX_OUTING_HOURS} hours.`;

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const type = document.getElementById('outingTypeInput').value.trim();
        const startValue = startInput.value;
        const period = Number(periodInput.value);
        const reason = document.getElementById('outingReasonInput').value.trim();
        const startAt = new Date(startValue);
        const now = new Date();

        if (!type) return showMessage('Please select an outing type.', true);
        if (!startValue || Number.isNaN(startAt.getTime()) || startAt <= now) return showMessage('Please choose a future start date and time.', true);
        if (!Number.isInteger(period) || period < 1 || period > MAX_OUTING_HOURS) return showMessage(`Outing period must be between 1 and ${MAX_OUTING_HOURS} hours.`, true);
        if (reason.length < 5) return showMessage('Please enter a reason with at least 5 characters.', true);

        const endAt = new Date(startAt.getTime() + period * 60 * 60 * 1000);
        const requests = loadRequests();
        requests.push({
            id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
            type, startAt: startAt.toISOString(), endAt: endAt.toISOString(), period, reason,
            status: 'approved', parentApproval: 'approved', createdAt: new Date().toISOString()
        });
        try {
            saveRequests(requests);
        } catch (error) {
            return showMessage('Could not save the request. Your browser storage may be full or disabled.', true);
        }
        renderRequests();
        form.reset();
        showMessage('Request approved automatically (demo).', false);
        window.setTimeout(() => { closeModal(); msgDiv.textContent = ''; }, 650);
    });

    tbody.addEventListener('click', function (e) {
        const button = e.target.closest('button[data-action]');
        if (!button) return;
        const id = button.dataset.id;
        if (button.dataset.action === 'details') showDetails(id);
        if (button.dataset.action === 'cancel') {
            const requests = loadRequests();
            const req = requests.find(r => r.id === id);
            if (!req || req.status !== 'pending') return;
            if (!window.confirm('Cancel this outing request?')) return;
            req.status = 'cancelled';
            req.parentApproval = 'not required';
            saveRequests(requests);
            renderRequests();
        }
    });

    document.addEventListener('DOMContentLoaded', function () {
        renderRequests();
        startInput.min = localDateTimeValue(new Date());
    });
    // Render immediately too, in case this script is evaluated after DOMContentLoaded.
    renderRequests();
})();

;

            function toggleNav() {
                const sideNav = document.getElementById('sideNav');
                const mainContent = document.querySelector('.main-content');
                const navToggler = document.getElementById('navToggler');
                const toggleIcon = document.getElementById('toggleIcon');
                const topNavBar = document.getElementById('topNav');
                sideNav.classList.toggle('collapsed');
                mainContent.classList.toggle('collapsed');
                topNavBar.classList.toggle('collapsed');
                navToggler.classList.toggle('rotated');

            }
            document.addEventListener('DOMContentLoaded', function () {
                const mobileMenuBtn = document.getElementById('mobileMenuBtn');
                const navOverlay = document.getElementById('navOverlay');
                const sideNav = document.getElementById('sideNav');
                if (window.innerWidth <= 992) {
                    sideNav.classList.add('mobile-view');
                }
                mobileMenuBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    navOverlay.classList.toggle('active');
                    document.body.style.overflow = navOverlay.classList.contains('active') ? 'hidden' : 'auto';
                });
                navOverlay.addEventListener('click', function () {
                    navOverlay.classList.remove('active');
                    document.body.style.overflow = 'auto';
                });
                sideNav.addEventListener('click', function (e) {
                    e.stopPropagation();
                });
                window.addEventListener('resize', function () {
                    if (window.innerWidth > 992) {
                        sideNav.classList.remove('mobile-view');
                        navOverlay.classList.remove('active');
                        document.body.style.overflow = 'auto';
                    } else {
                        sideNav.classList.add('mobile-view');
                    }
                });
            });
            document.addEventListener('DOMContentLoaded', function () {
                const currentPath = window.location.pathname;
                document.querySelectorAll('.nav-links a').forEach(link => {
                    if (link.getAttribute('href') === currentPath) {
                        link.classList.add('active');
                    }
                });

                document.querySelectorAll('.bottom-nav a').forEach(link => {
                    if (link.getAttribute('href') === currentPath) {
                        link.classList.add('active');
                    }
                });
            });
        
;

            class Notifier {
                constructor() {
                    this.container = document.createElement('div');
                    this.container.id = 'notification-container';
                    this.container.className = 'notification-container';
                    document.body.appendChild(this.container);
                }

                show(message, type = 'success', duration = 5000) {
                    const notification = document.createElement('div');
                    notification.className = `notification notification-${type}`;
                    notification.style.setProperty('--duration', `${duration}ms`);

                    const icon = this.getIcon(type);
                    notification.innerHTML = `
                    <span class="notification-icon">${icon}</span>
                    <span class="notification-message">${message}</span>
                `;

                    this.container.appendChild(notification);
                    void notification.offsetWidth;

                    notification.classList.add('show');
                    notification.addEventListener('mouseenter', () => {
                        const progress = notification.querySelector('::after');
                        if (progress) progress.style.animationPlayState = 'paused';
                    });

                    notification.addEventListener('mouseleave', () => {
                        const progress = notification.querySelector('::after');
                        if (progress) progress.style.animationPlayState = 'running';
                    });

                    setTimeout(() => {
                        notification.classList.remove('show');
                        setTimeout(() => {
                            notification.remove();
                        }, 500);
                    }, duration);
                }


                getIcon(type) {
                    const icons = {
                        success: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-check-circle-fill" viewBox="0 0 16 16">
                            <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/>
                            </svg>`,
                        warning: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-exclamation-triangle-fill" viewBox="0 0 16 16">
                            <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5m.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2"/>
                            </svg>`,
                        error: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-x-circle-fill" viewBox="0 0 16 16">
                            <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M5.354 4.646a.5.5 0 1 0-.708.708L7.293 8l-2.647 2.646a.5.5 0 0 0 .708.708L8 8.707l2.646 2.647a.5.5 0 0 0 .708-.708L8.707 8l2.647-2.646a.5.5 0 0 0-.708-.708L8 7.293z"/>
                            </svg>`
                    };
                    return icons[type] || `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-check-circle-fill" viewBox="0 0 16 16">
                            <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0m-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/>
                            </svg>`;
                }

                success(message, duration = 5000) {
                    this.show(message, 'success', duration);
                }

                warning(message, duration = 5000) {
                    this.show(message, 'warning', duration);
                }

                error(message, duration = 5000) {
                    this.show(message, 'error', duration);
                }
            }

            class Confirmer {
                constructor() {
                    this.modal = document.createElement('div');
                    this.modal.id = 'confirm-modal';
                    this.modal.className = 'confirm-modal-overlay';
                    this.modal.innerHTML = `
                    <div class="confirm-modal-content">
                        <div class="confirm-modal-header">
                            <h3 class="confirm-modal-title">Confirm Action</h3>
                            <button class="confirm-modal-close">&times;</button>
                        </div>
                        <div class="confirm-modal-body"></div>
                        <div class="confirm-modal-footer">
                            <button class="btn btn-secondary confirm-modal-cancel">Cancel</button>
                            <button class="btn btn-primary confirm-modal-ok">Confirm</button>
                        </div>
                    </div>
                `;
                    document.body.appendChild(this.modal);

                    this.title = this.modal.querySelector('.confirm-modal-title');
                    this.body = this.modal.querySelector('.confirm-modal-body');
                    this.okBtn = this.modal.querySelector('.confirm-modal-ok');
                    this.cancelBtn = this.modal.querySelector('.confirm-modal-cancel');
                    this.closeBtn = this.modal.querySelector('.confirm-modal-close');

                    [this.okBtn, this.cancelBtn].forEach(btn => {
                        btn.classList.add('btn-ripple');
                    });

                    this.setupEvents();
                }

                setupEvents() {
                    this.okBtn.addEventListener('click', () => this.resolve(true));
                    this.cancelBtn.addEventListener('click', () => this.resolve(false));
                    this.closeBtn.addEventListener('click', () => this.resolve(false));
                    this.modal.addEventListener('click', (e) => {
                        if (e.target === this.modal) this.resolve(false);
                    });
                }

                show(title, message, options = {}) {
                    this.title.textContent = title;
                    this.body.innerHTML = message;

                    if (options.okText) {
                        this.okBtn.textContent = options.okText;
                    }
                    if (options.cancelText) {
                        this.cancelBtn.textContent = options.cancelText;
                    }

                    this.modal.classList.add('active');

                    return new Promise((resolve) => {
                        this.resolve = (result) => {
                            if (options.okText) this.okBtn.textContent = 'Confirm';
                            if (options.cancelText) this.cancelBtn.textContent = 'Cancel';

                            this.modal.classList.remove('active');
                            resolve(result);
                        };
                    });
                }
            }

            window.notifier = new Notifier();
            window.confirmer = new Confirmer();
            window.addEventListener('keydown', function (e) {
                const confirmModal = document.getElementById('confirm-modal');
                if (confirmModal && confirmModal.classList.contains('active') && e.key === 'Escape') {
                    confirmModal.classList.remove('active');
                }
            });
        
;

            document.addEventListener('DOMContentLoaded', function () {
                const profile = document.getElementById('userProfileDropdown');
                const menu = document.getElementById('profileDropdownMenu');
                if (profile && menu) {
                    profile.addEventListener('click', function (e) {
                        e.stopPropagation();
                        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
                    });
                    menu.addEventListener('click', function (e) {
                        e.stopPropagation();
                    });
                    document.addEventListener('click', function () {
                        menu.style.display = 'none';
                    });
                }
            });
        
;

            function showMainLoader() {
                document.getElementById('main-loader-overlay').style.display = 'flex';
            }
            function hideMainLoader() {
                document.getElementById('main-loader-overlay').style.display = 'none';
            }
        
;

            let html5QrCode = null;
            let isScanning = false;
            let audioCtx = null;

            function initAudio() {
                if (!audioCtx) {
                    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                }
            }

            function playBeep(type) {
                initAudio();
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                if (type === 'success') {
                    beep(800, 100, 0.1);
                    setTimeout(() => beep(1000, 150, 0.1), 150);
                } else {
                    beep(200, 400, 0.2, 'square');
                    setTimeout(() => beep(150, 300, 0.2, 'sawtooth'), 200);
                }
            }

            function beep(frequency, duration, vol, type = 'sine') {
                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();
                oscillator.type = type;
                oscillator.frequency.value = frequency;
                gainNode.gain.value = vol;
                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                oscillator.start();
                setTimeout(() => oscillator.stop(), duration);
            }

            function fixScannerVideoStyles() {
                // NOTE: Do NOT override video inline styles — that breaks scanning!
                // The library uses video.videoWidth/videoHeight for scan math.
                // We only hide the library's own chrome UI.
                [
                    'html5qr-code-full-region__header_message',
                    'html5qr-code-full-region__dashboard',
                    'html5qr-code-full-region__scan_type_change_anchor',
                    'html5qr-code-full-region__dashboard_section',
                    'html5-qrcode-anchor-scan-type-change',
                    'qr-shaded-region',
                ].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.style.display = 'none';
                });
                document.querySelectorAll('[id^="html5-qrcode-button"]').forEach(el => el.style.display = 'none');

                // Stretch the library's wrapper div so video centres nicely
                const fullRegion = document.getElementById('html5qr-code-full-region');
                if (fullRegion) {
                    fullRegion.style.position = 'absolute';
                    fullRegion.style.inset = '0';
                    fullRegion.style.width = '100%';
                    fullRegion.style.height = '100%';
                    fullRegion.style.border = 'none';
                    fullRegion.style.display = 'flex';
                    fullRegion.style.alignItems = 'center';
                    fullRegion.style.justifyContent = 'center';
                }
            }

            async function openScannerModal() {
                const modal = document.getElementById('qrScannerModal');
                modal.classList.add('active');
                document.body.style.overflow = 'hidden';

                // Show scanner UI, hide result
                document.getElementById('scanner-ui-overlay').style.display = 'flex';
                document.getElementById('scanner-instruction-text').style.display = 'block';
                const rc = document.getElementById('scanner-result-container');
                rc.style.display = 'none';
                rc.innerHTML = '';

                initAudio();

                if (!html5QrCode) {
                    html5QrCode = new Html5Qrcode("scanner-reader");
                }

                try {
                    isScanning = true;
                    await html5QrCode.start(
                        { facingMode: "environment" },
                        { 
                            fps: 10
                        },
                        onScanSuccess,
                        onScanFailure
                    );
                    fixScannerVideoStyles();
                    setTimeout(fixScannerVideoStyles, 500);
                } catch (err) {
                    console.error("Camera error:", err);
                    if (window.notifier) window.notifier.error("Camera access denied.");
                    else alert("Camera access denied.");
                }
            }

            function closeScannerModal() {
                const modal = document.getElementById('qrScannerModal');
                modal.classList.remove('active');
                document.body.style.overflow = 'auto';

                if (html5QrCode && isScanning) {
                    html5QrCode.stop().then(() => {
                        isScanning = false;
                    }).catch(err => console.error("Error stopping scanner", err));
                }
            }

            function onScanFailure(error) {
                // keep scanning
            }

            function onScanSuccess(decodedText, decodedResult) {
                if (!isScanning) return;
                html5QrCode.stop().then(() => {
                    isScanning = false;
                    processScan(decodedText);
                }).catch(err => {
                    isScanning = false;
                    processScan(decodedText);
                });
            }

            async function processScan(studentId) {
                // Hide scanner overlay decorations
                document.getElementById('scanner-ui-overlay').style.display = 'none';
                document.getElementById('scanner-instruction-text').style.display = 'none';

                const resultContainer = document.getElementById('scanner-result-container');
                resultContainer.style.display = 'flex';

                // Loading state
                resultContainer.innerHTML = `
                    <div class="scan-result-card">
                        <div style="padding: 20px 0;">
                            <div style="display:inline-block;width:48px;height:48px;border-radius:50%;border:3px solid #e5e7eb;border-top-color:#1a237e;animation:scan-spin 0.9s linear infinite;"></div>
                            <p style="color:#6b7280;margin-top:16px;font-size:15px;">Fetching student details…</p>
                        </div>
                    </div>
                    <style>@keyframes scan-spin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}</style>
                `;

                try {
                    const response = await fetch('/api/mess-scan/', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRFToken': typeof getCookie === 'function' ? getCookie('csrftoken') : ''
                        },
                        body: JSON.stringify({ student_id: studentId })
                    });

                    const data = await response.json();

                    if (data.student) {
                        const student = data.student;
                        const isAllowed = data.status === 'allowed';
                        const isWarning = data.status === 'warning';

                        if (isAllowed) playBeep('success');
                        else playBeep('error');

                        const color = isAllowed ? '#10b981' : (isWarning ? '#f59e0b' : '#ef4444');
                        const bgColor = isAllowed ? '#f0fdf4' : (isWarning ? '#fffbeb' : '#fff1f2');
                        const label = isAllowed ? '✓ Attendance Recorded' : (isWarning ? 'Already Checked In' : '✗ Access Denied (Not Recorded)');

                        const avatarHtml = (student.photo_url || student.profile_picture_url)
                            ? `<img src="${student.photo_url || student.profile_picture_url}" class="scan-avatar" style="border-color:${color};">`
                            : `<div class="scan-avatar" style="border-color:${color};">${student.name.charAt(0).toUpperCase()}</div>`;

                        const mealLine = data.meal ? `<p class="scan-result-course">${data.meal}</p>` : '';

                        resultContainer.innerHTML = `
                            <div class="scan-result-card">
                                <h2 style="font-size:20px;font-weight:700;color:${color};margin:0 0 20px;">${label}</h2>
                                ${avatarHtml}
                                <p class="scan-result-name">${student.name}</p>
                                <p class="scan-result-course">${student.course || ''}</p>
                                ${mealLine}
                                <div class="scan-fee-badge" style="background:${bgColor};color:${color};">
                                    ${data.message}
                                </div>
                                <button class="scan-action-btn" onclick="openScannerModal()">
                                    Scan Another
                                </button>
                            </div>
                        `;
                    } else {
                        playBeep('error');
                        resultContainer.innerHTML = `
                            <div class="scan-result-card">
                                <div class="scan-status-icon" style="background:#fee2e2;">
                                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="12" y1="16" x2="12" y2="16"/></svg>
                                </div>
                                <h2 style="font-size:20px;font-weight:700;color:#ef4444;margin:8px 0 12px;">Scan Failed</h2>
                                <p style="color:#6b7280;margin:0 0 24px;font-size:14px;">${data.message}</p>
                                <button class="scan-action-btn" onclick="openScannerModal()">Try Again</button>
                            </div>
                        `;
                    }

                } catch (error) {
                    playBeep('error');
                    resultContainer.innerHTML = `
                        <div class="scan-result-card">
                            <div class="scan-status-icon" style="background:#fee2e2;">
                                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/></svg>
                            </div>
                            <h2 style="font-size:20px;font-weight:700;color:#ef4444;margin:8px 0 12px;">Network Error</h2>
                            <p style="color:#6b7280;margin:0 0 24px;font-size:14px;">Could not connect to the server. Check your connection.</p>
                            <button class="scan-action-btn" onclick="openScannerModal()">Try Again</button>
                        </div>
                    `;
                }
            }
        
;

            function upgradeSingleSelect($sel) {
                if ($sel.prop('multiple')) return;
                if (window.jQuery && $.fn.select2 && !$sel.data('select2') && !$sel.hasClass('select2-hidden-accessible')) {
                    $sel.select2({
                        width: '100%',
                        dropdownParent: $('body'),
                        minimumResultsForSearch: 15
                    });
                }
            }

            function initCustomSleekSelects() {
                if (window.jQuery && $.fn.select2) {
                    $('select:not(.no-select2):not([multiple])').each(function() {
                        upgradeSingleSelect($(this));
                    });
                }
            }

            document.addEventListener('DOMContentLoaded', function() {
                initCustomSleekSelects();

                if (window.jQuery) {
                    // Bridge jQuery Select2 select events to vanilla DOM change events
                    $(document).on('change select2:select', 'select', function(e) {
                        if (e.originalEvent === undefined) {
                            var evt = new Event('change', { bubbles: true });
                            this.dispatchEvent(evt);
                        }
                    });
                }

                // Ultimate DOM Mutation Observer for dynamically added nested dropdowns (like + Add Responsible Person)
                var observer = new MutationObserver(function(mutations) {
                    mutations.forEach(function(mut) {
                        if (mut.type === 'childList') {
                            mut.addedNodes.forEach(function(node) {
                                if (node.nodeName === 'SELECT') {
                                    upgradeSingleSelect($(node));
                                } else if (node.nodeType === 1) {
                                    var selects = node.querySelectorAll ? node.querySelectorAll('select:not(.no-select2):not([multiple])') : [];
                                    for (var i = 0; i < selects.length; i++) {
                                        upgradeSingleSelect($(selects[i]));
                                    }
                                    if (node.nodeName === 'OPTION' && node.parentNode && $(node.parentNode).hasClass('select2-hidden-accessible')) {
                                        $(node.parentNode).trigger('change.select2');
                                    }
                                }
                            });
                        }
                    });
                });
                observer.observe(document.body, { childList: true, subtree: true });
            });

            window.addEventListener('load', initCustomSleekSelects);
            document.addEventListener('click', function() {
                setTimeout(initCustomSleekSelects, 50);
            });
        
;

document.addEventListener('click', function (event) {
    const link = event.target.closest('a[data-static-nav="true"]');
    if (link) event.preventDefault();
});
