// Global state
let currentProducts = [];
let filteredProducts = [];
let selectedGame = null;
let currentSort = 'newest';
let currentUser = null;
let authToken = null;
let currentAccountDetails = null;
let currentChat = null;
let myAccounts = [];
let chatPartners = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});
// Обновите функцию initializeAllModals чтобы включить все модалки
function initializeAllModals() {
    console.log('🔧 Инициализация модальных окон...');
    
    // Инициализация модалки сообщений
    initializeMessagesModal();
    
    // Инициализация модалки продавца
    initializeSellerChatModal();
    
    // Инициализация модалки деталей аккаунта
    initializeAccountDetailsModal();
    
    // Инициализация модалки входа
    const closeLoginBtn = document.getElementById('closeModal');
    if (closeLoginBtn) {
        closeLoginBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeLoginModal();
        });
    }
    
    // Инициализация модалки продажи
    const closeSellBtn = document.getElementById('closeModal23');
    if (closeSellBtn) {
        closeSellBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeSellModal();
        });
    }
    
    // Инициализация модалки моих чатов
    const closeMyChatsBtn = document.getElementById('closeMyChatsModal');
    if (closeMyChatsBtn) {
        closeMyChatsBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeModal('myChatsModal');
        });
    }
    
    // Инициализация модалки моих объявлений
    const closeMyAccountsBtn = document.getElementById('closeMyAccountsModal');
    if (closeMyAccountsBtn) {
        closeMyAccountsBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeModal('myAccountsModal');
        });
    }
    
    // Закрытие при клике вне модалки для всех модалок
    const modals = [
        'myChatsModal', 
        'myAccountsModal', 
        'sellerChatModal', 
        'messagesModal',
        'accountDetailsModal',
        'loginModal',
        'loginModal23'
    ];
    
    modals.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.addEventListener('click', function(e) {
                if (e.target === this) {
                    closeModal(modalId);
                }
            });
        }
    });
    
    // Глобальный обработчик ESC
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            // Закрываем все активные модалки
            modals.forEach(modalId => {
                const modal = document.getElementById(modalId);
                if (modal && modal.classList.contains('active')) {
                    closeModal(modalId);
                }
            });
        }
    });
    
    console.log('✅ Все модальные окна инициализированы');
}
function initializeApp() {
    console.log('🚀 Инициализация приложения...');
    
    currentProducts = [];
    filteredProducts = [];
    
    attachEventListeners();
    updateProductsList();
    initializeAllModals();
    
    const savedUser = localStorage.getItem('currentUser');
    const savedToken = localStorage.getItem('authToken');
    
    if (savedUser && savedToken) {
        currentUser = JSON.parse(savedUser);
        authToken = savedToken;
        updateUIForLoggedInUser();
        loadMyAccounts();
        loadChatPartners();
        console.log('✅ Пользователь авторизован:', currentUser.username);
    } else {
        const userToggle = document.getElementById('userToggle');
        if (userToggle) {
            userToggle.onclick = openLoginModal;
        }
        console.log('ℹ️ Пользователь не авторизован');
    }
    
    initializeSellForm();
    initializeAccountDetailsModal();
    initializeMessagesModal();
    initializeSellerChatModal();
    
    console.log('✅ Приложение полностью инициализировано');
}
function initializeSellerChatModal() {
    const modal = document.getElementById('sellerChatModal');
    const closeBtn = document.getElementById('closeSellerChatModal');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeSellerChatModal();
        });
    }
    
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeSellerChatModal();
            }
        });
    }
}
async function loadMyAccounts() {
    if (!currentUser || !authToken) return;

    try {
        const response = await fetch('/api/my-accounts', {
            headers: {
                'Authorization': 'Bearer ' + authToken
            }
        });

        if (response.ok) {
            myAccounts = await response.json();
            console.log('📋 Мои аккаунты:', myAccounts);
            renderMyAccounts();
        }
    } catch (error) {
        console.error('❌ Ошибка загрузки моих аккаунтов:', error);
    }
}

// Загрузка списка чатов
async function loadChatPartners() {
    if (!currentUser || !authToken) return;

    try {
        const response = await fetch('/api/chat-partners', {
            headers: {
                'Authorization': 'Bearer ' + authToken
            }
        });

        if (response.ok) {
            chatPartners = await response.json();
            console.log('👥 Список чатов:', chatPartners);
            renderChatPartners();
        }
    } catch (error) {
        console.error('❌ Ошибка загрузки списка чатов:', error);
    }
}

// Рендеринг списка чатов
// Обновите функцию renderChatPartners
function renderChatPartners() {
    const container = document.getElementById('chatPartnersList');
    if (!container) return;

    if (!chatPartners || chatPartners.length === 0) {
        container.innerHTML = `
            <div class="no-chats">
                <i class="fas fa-comments"></i>
                <p>У вас пока нет сообщений</p>
            </div>
        `;
        return;
    }

    // Фильтруем чаты - убираем дубликаты и собственные ID
    const uniqueChats = chatPartners.filter(partner => 
        partner.user_id !== currentUser.id
    );

    if (uniqueChats.length === 0) {
        container.innerHTML = `
            <div class="no-chats">
                <i class="fas fa-comments"></i>
                <p>У вас пока нет сообщений</p>
            </div>
        `;
        return;
    }

    const partnersHTML = uniqueChats.map(partner => {
        const isSeller = currentUser.id === partner.account_owner_id;
        const role = isSeller ? 'seller' : 'buyer';
        const roleText = isSeller ? 'Вы продавец' : 'Вы покупатель';
        
        return `
            <div class="chat-partner" onclick="openChatWithPartner(${partner.user_id}, ${partner.account_id}, '${escapeHtml(partner.username)}', ${partner.account_owner_id})">
                <div class="partner-avatar">
                    ${partner.username.charAt(0).toUpperCase()}
                </div>
                <div class="partner-info">
                    <div class="partner-name">${partner.username}</div>
                    <div class="chat-preview">
                        <span class="account-title">${partner.account_title}</span>
                        <span class="message-count">${partner.message_count} сообщ.</span>
                    </div>
                    <div class="last-message-time">
                        ${formatMessageTime(partner.last_message_time)}
                    </div>
                    <div class="chat-role">
                        <span class="role-badge ${role}">${roleText}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = partnersHTML;
}

// Открытие чата с партнером (для продавца)
// Обновите функцию openChatWithPartner
function openChatWithPartner(userId, accountId, username, accountOwnerId) {
    console.log('🔗 Открытие чата:', { userId, accountId, username, accountOwnerId, currentUser: currentUser });
    
    if (!currentUser) {
        showToast('❌ Пожалуйста, войдите в систему');
        openLoginModal();
        return;
    }

    // Определяем роли
    const isCurrentUserSeller = currentUser.id === accountOwnerId;
    const sellerId = isCurrentUserSeller ? currentUser.id : userId;
    const buyerId = isCurrentUserSeller ? userId : currentUser.id;

    currentChat = {
        accountId: accountId,
        sellerId: sellerId,
        buyerId: buyerId,
        partnerName: username,
        accountOwnerId: accountOwnerId
    };

    console.log('💬 Параметры чата:', currentChat);

    if (isCurrentUserSeller) {
        // Текущий пользователь - продавец
        console.log('👑 Открытие чата как продавец');
        renderSellerChatModal();
        openSellerChatModal();
    } else {
        // Текущий пользователь - покупатель
        console.log ('🛒 Открытие чата как покупатель');
        renderMessageModal();
        openMessagesModal();
    }
    
    // Закрываем модалку списка чатов
    closeModal('myChatsModal');
}

// Рендеринг модального окна чата для продавца
// Обновите функцию renderSellerChatModal
function renderSellerChatModal() {
    const container = document.getElementById('sellerChatModalContent');
    if (!container || !currentChat) {
        console.error('❌ Нет контейнера или данных чата продавца');
        return;
    }

    const modalHTML = `
        <div class="messages-header">
            <h3>Переписка с ${currentChat.partnerName}</h3>
            <div class="chat-info">
                <span>Объявление: #${currentChat.accountId}</span>
                <span class="chat-role-badge">Вы продавец</span>
            </div>
        </div>
        
        <div class="messages-container" id="sellerMessagesContainer">
            <div class="no-messages" id="noSellerMessages">
                <i class="fas fa-comments"></i>
                <p>Начните общение с покупателем</p>
            </div>
        </div>
        
        <div class="message-input-container">
            <textarea id="sellerMessageInput" placeholder="Введите ваше сообщение..." rows="3"></textarea>
            <button class="btn-send-message" onclick="sendMessageAsSeller()">
                <i class="fas fa-paper-plane"></i>
                Отправить
            </button>
        </div>
    `;

    container.innerHTML = modalHTML;
    loadMessagesForSeller();
}
function debugChatInfo() {
    console.log('🐛 Отладочная информация:');
    console.log('👤 Текущий пользователь:', currentUser);
    console.log('💬 Текущий чат:', currentChat);
    console.log('🔑 Токен:', authToken ? 'присутствует' : 'отсутствует');
    console.log('📋 Список чатов:', chatPartners);
}
// Отправка сообщения как продавец
async function sendMessageAsSeller() {
    const messageInput = document.getElementById('sellerMessageInput');
    const content = messageInput.value.trim();

    if (!content) {
        showToast('❌ Введите текст сообщения');
        return;
    }

    if (!currentChat || !currentUser) {
        showToast('❌ Ошибка отправки сообщения');
        return;
    }

    try {
        const response = await fetch('/api/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + authToken
            },
            body: JSON.stringify({
                to_user_id: currentChat.buyerId, // Отправляем покупателю
                account_id: currentChat.accountId,
                content: content
            })
        });

        const result = await response.json();

        if (response.ok && result.success) {
            messageInput.value = '';
            showToast('✅ Сообщение отправлено');
            loadMessagesForSeller();
            loadChatPartners(); // Обновляем список чатов
        } else {
            showToast('❌ ' + result.message);
        }
    } catch (error) {
        console.error('❌ Ошибка отправки сообщения:', error);
        showToast('❌ Ошибка отправки сообщения');
    }
}

// Загрузка сообщений для продавца
async function loadMessagesForSeller() {
    if (!currentUser || !currentChat) return;

    try {
        const response = await fetch('/api/messages', {
            headers: {
                'Authorization': 'Bearer ' + authToken
            }
        });

        const messages = await response.json();
        renderSellerMessages(messages);
    } catch (error) {
        console.error('❌ Ошибка загрузки сообщений:', error);
    }
}

// Рендеринг сообщений для продавца
function renderSellerMessages(messages) {
    const container = document.getElementById('sellerMessagesContainer');
    const noMessages = document.getElementById('noSellerMessages');

    if (!messages || messages.length === 0) {
        if (noMessages) noMessages.style.display = 'block';
        if (container) container.innerHTML = '';
        return;
    }

    if (noMessages) noMessages.style.display = 'none';

    // Фильтруем сообщения по текущему чату
    const chatMessages = messages.filter(msg => 
        msg.account_id === currentChat.accountId && 
        ((msg.from_user_id === currentChat.buyerId && msg.to_user_id === currentChat.sellerId) ||
         (msg.from_user_id === currentChat.sellerId && msg.to_user_id === currentChat.buyerId))
    );

    if (chatMessages.length === 0) {
        if (noMessages) noMessages.style.display = 'block';
        container.innerHTML = '';
        return;
    }

    const messagesHTML = chatMessages.map(message => {
        const isOwnMessage = message.from_user_id === currentUser.id;
        const messageClass = isOwnMessage ? 'message own-message' : 'message other-message';
        
        return `
            <div class="${messageClass}">
                <div class="message-content">
                    <div class="message-text">${message.content}</div>
                    <div class="message-time">${formatMessageTime(message.created_at)}</div>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = messagesHTML;
    container.scrollTop = container.scrollHeight;
}

// Управление модальным окном чата продавца
function openSellerChatModal() {
    const modal = document.getElementById('sellerChatModal');
    if (modal) {
        modal.classList.add('active');
        console.log('✅ Модалка чата продавца открыта');
    } else {
        console.error('❌ Модалка sellerChatModal не найдена');
    }
}

function closeSellerChatModal() {
    const modal = document.getElementById('sellerChatModal');
    if (modal) {
        modal.classList.remove('active');
    }
    currentChat = null;
}

// Обновите updateUIForLoggedInUser() для добавления кнопки чатов
function updateUIForLoggedInUser() {
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn && currentUser) {
        loginBtn.innerHTML = `
            <i class="fas fa-user-circle"></i>
            ${currentUser.username}
            <div class="user-menu">
                <div class="menu-item" onclick="openMyChats()">
                    <i class="fas fa-comments"></i>
                    Мои чаты
                </div>
                <div class="menu-item" onclick="openMyAccounts()">
                    <i class="fas fa-list"></i>
                    Мои объявления
                </div>
                <div class="menu-item" onclick="logout()">
                    <i class="fas fa-sign-out-alt"></i>
                    Выйти
                </div>
            </div>
        `;
    }
}

// Открытие списка чатов
function openMyChats() {
    if (!currentUser || !authToken) {
        showToast('❌ Пожалуйста, войдите в систему');
        return;
    }
    
    console.log('🔍 Загрузка списка чатов...');
    loadChatPartners();
    const modal = document.getElementById('myChatsModal');
    if (modal) {
        modal.classList.add('active');
    }
}

// Открытие списка моих объявлений
function openMyAccounts() {
    if (!currentUser || !authToken) {
        showToast('❌ Пожалуйста, войдите в систему');
        return;
    }
    
    loadMyAccounts();
    const modal = document.getElementById('myAccountsModal');
    if (modal) {
        modal.classList.add('active');
    }
}
// Load accounts from server
async function loadAccounts() {
    console.log('🔄 Загрузка аккаунтов из БД...');
    
    try {
        const response = await fetch('/api/accounts');
        console.log('📊 HTTP статус:', response.status, response.statusText);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const accounts = await response.json();
        console.log('📥 Получены аккаунты из БД:', accounts);
        
        currentProducts = accounts;
        filteredProducts = [...accounts];
        
        // Рендерим игры после загрузки аккаунтов
        renderGameCategories();
        renderProducts();
        
    } catch (error) {
        console.error('❌ Ошибка загрузки аккаунтов:', error);
        showToast('❌ Error loading accounts');
        
        // Показываем пустое состояние
        currentProducts = [];
        filteredProducts = [];
        renderProducts();
    }
}

// Render products
// Обновите функцию renderProducts
function renderProducts() {
    const container = document.getElementById('productsGrid');
    const noResults = document.getElementById('noResults');
    
    if (filteredProducts.length === 0) {
        container.style.display = 'none';
        noResults.style.display = 'block';
        noResults.innerHTML = `
            <div class="no-results">
                <i class="fas fa-search"></i>
                <h3>Аккаунты не найдены</h3>
                <p>Попробуйте изменить фильтры или будьте первым, кто добавит аккаунт!</p>
            </div>
        `;
        return;
    }
    
    container.style.display = 'grid';
    noResults.style.display = 'none';
    
    const productsHTML = filteredProducts.map(product => `
        <div class="product-card" data-account-id="${product.id}">
            <div class="product-image">
                <img src="/static/images/game-${product.game ? product.game.toLowerCase() : 'default'}.jpg" 
                     alt="${product.game}" 
                     onerror="this.src='/static/images/default-account.jpg'">
                <span class="product-badge">${product.category || 'Account'}</span>
                <div class="game-tag">${product.game || 'Unknown'}</div>
            </div>
            <div class="product-info">
                <div class="product-game">${product.game || 'Unknown Game'}</div>
                <div class="product-title">${product.title}</div>
                <div class="product-description">${product.description}</div>
                <div class="product-footer">
                    <div class="product-seller">
                        <div class="seller-avatar">${product.seller_name ? product.seller_name.charAt(0).toUpperCase() : 'U'}</div>
                        <div class="seller-name">${product.seller_name || 'Unknown'}</div>
                    </div>
                    <div class="product-price">${formatPrice(product.price)}</div>
                </div>
                <div class="product-actions">
                    <button class="btn-message" onclick="openMessageModal(${product.id}, ${product.user_id}, '${escapeHtml(product.seller_name)}')">
                        <i class="fas fa-envelope"></i>
                        Написать
                    </button>
                    <button class="btn-details" onclick="showAccountDetails(${product.id}, event)">
                        <i class="fas fa-info-circle"></i>
                        Подробнее
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = productsHTML;
}

// Добавьте функцию escapeHtml для безопасной вставки строк
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event listeners
function attachEventListeners() {
    // Search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(function(e) {
            console.log('🔍 Поиск:', e.target.value);
            applyFilters();
        }, 300));
    }
    
    // Sort
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', function() {
            console.log('📊 Сортировка:', this.value);
            sortProducts(this.value);
            renderProducts();
        });
    }
    
    // Apply filters button
    const applyFiltersBtn = document.getElementById('applyFilters');
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', applyFilters);
    }
    
    // Clear filters button (добавьте кнопку в HTML если нужно)
    const clearFiltersBtn = document.getElementById('clearFilters');
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', resetFilters);
    }
    
    // Price inputs - применяем фильтры при изменении
    const minPriceInput = document.getElementById('minPrice');
    const maxPriceInput = document.getElementById('maxPrice');
    if (minPriceInput) {
        minPriceInput.addEventListener('input', debounce(applyFilters, 500));
    }
    if (maxPriceInput) {
        maxPriceInput.addEventListener('input', debounce(applyFilters, 500));
    }
    
    // Login modal
    const loginBtn = document.getElementById('loginBtn');
    if (loginBtn) {
        loginBtn.addEventListener('click', openLoginModal);
    }
    
    const closeModal = document.getElementById('closeModal');
    if (closeModal) {
        closeModal.addEventListener('click', closeLoginModal);
    }
    
    // Auth tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabType = this.dataset.tab;
            switchAuthTab(tabType);
        });
    });
    
    // Auth forms
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Sell button
    const sellBtn = document.getElementById('sellBtn');
    if (sellBtn) {
        sellBtn.addEventListener('click', function(e) {
            e.preventDefault();
            if (!currentUser) {
                openLoginModal();
                showToast('Please login to start selling');
            } else {
                openSellModal();
            }
        });
    }
    
    // Close modal on outside click
    const loginModal = document.getElementById('loginModal');
    if (loginModal) {
        loginModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeLoginModal();
            }
        });
    }
}
function renderMyAccounts() {
    const container = document.getElementById('myAccountsList');
    if (!container) return;

    if (!myAccounts || myAccounts.length === 0) {
        container.innerHTML = `
            <div class="no-accounts">
                <i class="fas fa-list"></i>
                <h3>У вас нет объявлений</h3>
                <p>Создайте первое объявление, чтобы начать продавать</p>
                <button class="btn-primary" onclick="openSellModal()">
                    <i class="fas fa-plus"></i>
                    Создать объявление
                </button>
            </div>
        `;
        return;
    }

    const accountsHTML = myAccounts.map(account => `
        <div class="my-account-item">
            <div class="account-header">
                <h4 class="account-title">${account.title}</h4>
                <span class="account-price">${formatPrice(account.price)}</span>
            </div>
            <div class="account-details">
                <span class="account-game">${account.game}</span>
                <span class="account-category">${account.category}</span>
                <span class="account-status ${account.status}">${account.status === 'active' ? 'Активно' : 'Неактивно'}</span>
            </div>
            <div class="account-actions">
                <button class="btn-small" onclick="showAccountDetails(${account.id})">
                    <i class="fas fa-eye"></i>
                    Просмотреть
                </button>
                <button class="btn-small btn-secondary" onclick="openChatForAccount(${account.id})">
                    <i class="fas fa-comments"></i>
                    Чаты
                </button>
            </div>
        </div>
    `).join('');

    container.innerHTML = accountsHTML;
}
function renderMessages(messages) {
    const container = document.getElementById('messagesContainer');
    const noMessages = document.getElementById('noMessages');

    if (!messages || messages.length === 0) {
        if (noMessages) noMessages.style.display = 'block';
        if (container) container.innerHTML = '';
        return;
    }

    if (noMessages) noMessages.style.display = 'none';

    // Фильтруем сообщения по текущему чату
    const chatMessages = messages.filter(msg => 
        msg.account_id === currentChat.accountId && 
        ((msg.from_user_id === currentChat.sellerId && msg.to_user_id === currentChat.buyerId) ||
         (msg.from_user_id === currentChat.buyerId && msg.to_user_id === currentChat.sellerId))
    );

    if (chatMessages.length === 0) {
        if (noMessages) noMessages.style.display = 'block';
        container.innerHTML = '';
        return;
    }

    const messagesHTML = chatMessages.map(message => {
        const isOwnMessage = message.from_user_id === currentUser.id;
        const messageClass = isOwnMessage ? 'message own-message' : 'message other-message';
        
        return `
            <div class="${messageClass}">
                <div class="message-content">
                    <div class="message-text">${message.content}</div>
                    <div class="message-time">${formatMessageTime(message.created_at)}</div>
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = messagesHTML;
    container.scrollTop = container.scrollHeight;
}

// Форматирование времени сообщения
function formatMessageTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) return 'только что';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} мин назад`;
    if (diff < 86400000) return date.toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'});
    
    return date.toLocaleDateString('ru-RU', {day: 'numeric', month: 'short'});
}

// Управление модальным окном сообщений


function closeMessagesModal() {
    const modal = document.getElementById('messagesModal');
    if (modal) modal.classList.remove('active');
    currentChat = null;
}

// Инициализация модального окна сообщений
function initializeMessagesModal() {
    const closeBtn = document.getElementById('closeMessagesModal');
    const modal = document.getElementById('messagesModal');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeMessagesModal();
        });
    }
    
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeMessagesModal();
            }
        });
    }
}
// Обновите функцию openMessageModal
function openMessageModal(accountId, sellerId, sellerName) {
    console.log('💬 Открытие модалки сообщения:', { accountId, sellerId, sellerName });
    
    if (!currentUser) {
        showToast('❌ Пожалуйста, войдите в систему чтобы написать сообщение');
        openLoginModal();
        return;
    }

    if (currentUser.id === sellerId) {
        showToast('ℹ️ Вы не можете написать себе');
        return;
    }

    currentChat = {
        accountId: accountId,
        sellerId: sellerId,
        buyerId: currentUser.id,
        partnerName: sellerName || 'Продавец',
        accountOwnerId: sellerId
    };

    console.log('💬 Создан чат:', currentChat);

    renderMessageModal();
    openMessagesModal();
}
function openMessagesModal() {
    const modal = document.getElementById('messagesModal');
    if (modal) {
        modal.classList.add('active');
        console.log('✅ Модалка сообщений открыта');
    } else {
        console.error('❌ Модалка messagesModal не найдена');
    }
}
// Рендеринг модального окна сообщений
// Обновите функцию renderMessageModal
function renderMessageModal() {
    const container = document.getElementById('messagesModalContent');
    if (!container || !currentChat) {
        console.error('❌ Нет контейнера или данных чата');
        return;
    }

    const modalHTML = `
        <div class="messages-header">
            <h3>Переписка с ${currentChat.partnerName}</h3>
            <div class="chat-info">
                <span>Объявление: #${currentChat.accountId}</span>
                <span class="chat-role-badge">${currentUser.id === currentChat.accountOwnerId ? 'Вы продавец' : 'Вы покупатель'}</span>
            </div>
        </div>
        
        <div class="messages-container" id="messagesContainer">
            <div class="no-messages" id="noMessages">
                <i class="fas fa-comments"></i>
                <p>Начните общение</p>
            </div>
        </div>
        
        <div class="message-input-container">
            <textarea id="messageInput" placeholder="Введите ваше сообщение..." rows="3"></textarea>
            <button class="btn-send-message" onclick="sendMessage()">
                <i class="fas fa-paper-plane"></i>
                Отправить
            </button>
        </div>
    `;

    container.innerHTML = modalHTML;

    // Загружаем историю сообщений
    loadMessages();
}
// Filter products
function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase().trim();
    const minPrice = parseFloat(document.getElementById('minPrice').value) || 0;
    const maxPriceInput = document.getElementById('maxPrice').value;
    const maxPrice = maxPriceInput ? parseFloat(maxPriceInput) : Infinity;

    // Получаем выбранные типы офферов
    const selectedTypes = [];
    document.querySelectorAll('.filter-checkbox input:checked').forEach(checkbox => {
        selectedTypes.push(checkbox.value);
    });

    console.log('🔍 Применение фильтров:', { 
        searchTerm, 
        minPrice, 
        maxPrice, 
        selectedGame,
        selectedTypes
    });

    filteredProducts = currentProducts.filter(product => {
        // Фильтр по игре
        if (selectedGame && product.game !== selectedGame) {
            return false;
        }
        
        // Фильтр по типу оффера
        if (selectedTypes.length > 0 && !selectedTypes.includes(product.category)) {
            return false;
        }
        
        // Поиск по тексту
        if (searchTerm) {
            const searchInTitle = product.title.toLowerCase().includes(searchTerm);
            const searchInGame = product.game.toLowerCase().includes(searchTerm);
            const searchInDescription = product.description.toLowerCase().includes(searchTerm);
            
            if (!searchInTitle && !searchInGame && !searchInDescription) {
                return false;
            }
        }
        
        // Фильтр по цене
        if (product.price < minPrice || product.price > maxPrice) {
            return false;
        }
        
        return true;
    });

    // Применяем сортировку
    sortProducts(currentSort);
    
    console.log(`✅ Отфильтровано: ${filteredProducts.length} из ${currentProducts.length}`);
    renderProducts();
}

// Sort products
function sortProducts(sortType) {
    currentSort = sortType;
    
    switch(sortType) {
        case 'price-low':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
        case 'newest':
            filteredProducts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            break;
        case 'oldest':
            filteredProducts.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            break;
        default:
            filteredProducts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
}

// Modal functions
function openLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.classList.add('active');
        // Сбрасываем формы при открытии
        document.getElementById('loginForm').reset();
        document.getElementById('registerForm').reset();
    }
}

function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

function openSellModal() {
    if (!currentUser) {
        showToast('❌ Пожалуйста, войдите в систему');
        openLoginModal();
        return;
    }
    
    const modal = document.getElementById('loginModal23');
    if (modal) {
        modal.classList.add('active');
        // Сбрасываем форму при открытии
        document.getElementById('sellform').reset();
    }
}

function closeMessagesModal() {
    const modal = document.getElementById('messagesModal');
    if (modal) {
        modal.classList.remove('active');
    }
    currentChat = null;
}

function switchAuthTab(tabType) {
    // Update tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabType);
    });
    
    // Update forms
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    if (loginForm) loginForm.style.display = tabType === 'login' ? 'block' : 'none';
    if (registerForm) registerForm.style.display = tabType === 'register' ? 'block' : 'none';
}

// Authentication handlers
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });
        
        const result = await response.json();
        console.log('📥 Ответ сервера:', result);
        
        if (response.ok && result.success) {
            // Save token and user data
            authToken = result.token;
            localStorage.setItem('authToken', result.token);
            
            currentUser = result.user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            updateUIForLoggedInUser();
            closeLoginModal();
            showToast('✅ ' + result.message);
            
            e.target.reset();
        } else {
            showToast('❌ ' + result.message);
        }
    } catch (error) {
        console.error('❌ Ошибка:', error);
        showToast('❌ Login error. Please try again.');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    
    if (password !== confirmPassword) {
        showToast('Passwords do not match!');
        return;
    }
    
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                username: username,
                email: email,
                password: password,
                confirm_password: confirmPassword
            })
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            showToast('✅ ' + result.message);
            
            // Switch to login tab after successful registration
            switchAuthTab('login');
            e.target.reset();
            
        } else {
            showToast('❌ ' + result.message);
        }
    } catch (error) {
        console.error('❌ Ошибка:', error);
        showToast('❌ Registration error. Please try again.');
    }
}
function resetFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('minPrice').value = '';
    document.getElementById('maxPrice').value = '';
    selectedGame = null;
    
    // Снимаем активный класс с игр
    const gameCategories = document.getElementById('gameCategories');
    if (gameCategories) {
        gameCategories.querySelectorAll('.game-category').forEach(c => c.classList.remove('active'));
    }
    
    applyFilters();
}
// Sell account form
async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const content = messageInput.value.trim();

    if (!content) {
        showToast('❌ Введите текст сообщения');
        return;
    }

    if (!currentChat || !currentUser) {
        showToast('❌ Ошибка отправки сообщения');
        return;
    }

    // Проверяем наличие токена
    if (!authToken) {
        showToast('❌ Требуется авторизация');
        openLoginModal();
        return;
    }

    console.log('📤 Отправка сообщения:', {
        to_user_id: currentChat.sellerId,
        account_id: currentChat.accountId,
        content: content
    });
    console.log('🔑 Токен:', authToken ? 'present' : 'missing');

    try {
        const response = await fetch('/api/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + authToken
            },
            body: JSON.stringify({
                to_user_id: currentChat.sellerId,
                account_id: currentChat.accountId,
                content: content
            })
        });

        console.log('📊 Статус ответа:', response.status);

        const result = await response.json();
        console.log('📥 Ответ сервера:', result);

        if (response.ok && result.success) {
            messageInput.value = '';
            showToast('✅ Сообщение отправлено');
            loadMessages();
        } else {
            showToast('❌ ' + result.message);
            // Если ошибка аутентификации, предлагаем перелогиниться
            if (result.message.includes('Authentication') || response.status === 401) {
                localStorage.removeItem('authToken');
                localStorage.removeItem('currentUser');
                authToken = null;
                currentUser = null;
                showToast('❌ Сессия истекла, войдите снова');
                openLoginModal();
            }
        }
    } catch (error) {
        console.error('❌ Ошибка отправки сообщения:', error);
        showToast('❌ Ошибка отправки сообщения');
    }
}

// Загрузить историю сообщений
async function loadMessages() {
    if (!currentUser) return;

    try {
        const response = await fetch('/api/messages', {
            headers: {
                'Authorization': 'Bearer ' + authToken
            }
        });

        const messages = await response.json();
        renderMessages(messages);
    } catch (error) {
        console.error('❌ Ошибка загрузки сообщений:', error);
    }
}

async function handleSellForm(e) {
    e.preventDefault();
    
    const title = document.getElementById('titleAcc').value;
    const description = document.getElementById('DescriptionAcc').value;
    const price = parseFloat(document.getElementById('PriceAcc').value);
    const game = document.getElementById('GameAcc').value;
    
    console.log('📤 Отправка данных аккаунта:', { title, description, price, game });

    // Validation
    if (!title || title.trim().length < 3) {
        showToast('❌ Title must be at least 3 characters');
        return;
    }
    
    if (!description || description.trim().length === 0) {
        showToast('❌ Description is required');
        return;
    }
    
    if (!price || price <= 0 || isNaN(price)) {
        showToast('❌ Price must be greater than 0');
        return;
    }
    
    if (!game || game.trim().length === 0) {
        showToast('❌ Game is required');
        return;
    }

    // Check authentication
    if (!currentUser || !authToken) {
        showToast('❌ Please login to sell accounts');
        closeSellModal();
        openLoginModal();
        return;
    }

    try {
        const response = await fetch('/api/accounts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + authToken
            },
            body: JSON.stringify({
                title: title.trim(),
                description: description.trim(),
                price: price,
                game: game.trim(),
                category: 'account'
            })
        });
        
        const result = await response.json();
        console.log('📥 Ответ сервера:', result);
        
        if (response.ok && result.success) {
            showToast('✅ ' + result.message);
            e.target.reset();
            closeSellModal();
            
            // Reload accounts list
            await loadAccounts();
            
        } else {
            showToast('❌ ' + result.message);
        }
    } catch (error) {
        console.error('❌ Ошибка:', error);
        showToast('❌ Connection error. Please try again.');
    }
}
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
    
    // Сбрасываем состояние чата если закрываем чат-модалки
    if (modalId === 'messagesModal' || modalId === 'sellerChatModal') {
        currentChat = null;
    }
}
function initializeSellForm() {
    const sellForm = document.getElementById('sellform');
    const closeBtn = document.getElementById('closeModal23');
    
    if (sellForm) {
        sellForm.addEventListener('submit', handleSellForm);
        console.log('✅ Sell form handler initialized');
    }
    
    if (closeBtn) {
        closeBtn.addEventListener('click', closeSellModal);
    }
    
    // Close modal on outside click
    const modal = document.getElementById('loginModal23');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeSellModal();
            }
        });
    }
}
function closeSellModal() {
    const modal = document.getElementById('loginModal23');
    if (modal) {
        modal.classList.remove('active');
    }
}
function renderGameCategories() {
    const container = document.getElementById('gameCategories');
    if (!container) return;

    const games = [...new Set(currentProducts.map(product => product.game))].filter(game => game);
    
    if (games.length === 0) {
        container.innerHTML = '<div class="no-games">Игры не найдены</div>';
        return;
    }

    const gameCounts = {};
    currentProducts.forEach(product => {
        if (product.game) {
            gameCounts[product.game] = (gameCounts[product.game] || 0) + 1;
        }
    });

    const gamesHTML = games.map(game => `
        <div class="game-category ${selectedGame === game ? 'active' : ''}" 
             data-game="${game}">
            <div class="game-icon">
                ${game.charAt(0).toUpperCase()}
            </div>
            <div class="game-info">
                <div class="game-name">${game}</div>
                <div class="game-count">${gameCounts[game] || 0} аккаунтов</div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = gamesHTML;

    container.querySelectorAll('.game-category').forEach(category => {
        category.addEventListener('click', function() {
            const game = this.dataset.game;
            
            container.querySelectorAll('.game-category').forEach(c => c.classList.remove('active'));
            
            if (selectedGame === game) {
                selectedGame = null;
            } else {
                selectedGame = game;
                this.classList.add('active');
            }
            
            console.log(`🎮 Выбрана игра: ${selectedGame || 'none'}`);
            applyFilters();
        });
    });
}
// Account details functionality
async function showAccountDetails(accountId, event) {
    if (event) {
        event.stopPropagation();
    }
    
    console.log('🔍 Загрузка деталей аккаунта:', accountId);
    
    try {
        const response = await fetch(`/api/account?id=${accountId}`);
        if (!response.ok) {
            throw new Error('Account not found');
        }
        const account = await response.json();
        currentAccountDetails = account;
        renderAccountDetails(account);
        openAccountDetailsModal();
    } catch (error) {
        console.error('❌ Ошибка загрузки деталей:', error);
        showToast('❌ Account not found');
    }
}

function renderAccountDetails(account) {
    const container = document.getElementById('accountDetailsContent');
    
    const canDelete = currentUser && 
                     (currentUser.id === account.user_id || currentUser.role === 'admin');
    
    const accountHTML = `
        <div class="account-details-container">
            <div class="account-details-header">
                <div class="account-badges">
                    <span class="account-game-badge">${account.game || 'Unknown'}</span>
                    <span class="account-category">${account.category || 'Account'}</span>
                </div>
                <div class="account-status ${account.status === 'active' ? 'active' : 'inactive'}">
                    ${account.status === 'active' ? 'Активно' : 'Неактивно'}
                </div>
            </div>
            
            <h2 class="account-title">${account.title}</h2>
            
            <div class="account-meta">
                <div class="account-seller">
                    <div class="seller-avatar-large">
                        ${account.seller_name ? account.seller_name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div class="seller-info">
                        <div class="seller-name">${account.seller_name || 'Неизвестный продавец'}</div>
                        <div class="account-date">Добавлено ${formatDate(account.created_at)}</div>
                    </div>
                </div>
                <div class="account-price-section">
                    <div class="account-price-large">${formatPrice(account.price)}</div>
                    <div class="price-label">Цена</div>
                </div>
            </div>
            
            <div class="account-description-section">
                <h3>Описание аккаунта</h3>
                <div class="account-description-full">${account.description}</div>
            </div>
            
            <div class="account-info-grid">
                <div class="info-item">
                    <div class="info-label">Игра</div>
                    <div class="info-value">${account.game || 'Не указана'}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Категория</div>
                    <div class="info-value">${account.category || 'Аккаунт'}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Статус</div>
                    <div class="info-value status-${account.status}">${account.status === 'active' ? 'Активно' : 'Неактивно'}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">ID объявления</div>
                    <div class="info-value">#${account.id}</div>
                </div>
            </div>
            
            <div class="account-actions">
                <button class="btn-message-large" onclick="openMessageModal(${account.id}, ${account.user_id}, '${account.seller_name}')">
                    <i class="fas fa-envelope"></i>
                    Написать продавцу
                </button>
                
                ${canDelete ? `
                    <button class="btn-delete-account" onclick="deleteAccount(${account.id})">
                        <i class="fas fa-trash"></i>
                        Удалить объявление
                    </button>
                ` : ''}
            </div>
            
            <div class="account-stats">
                <div class="stat-item">
                    <i class="fas fa-eye"></i>
                    <span>123 просмотров</span>
                </div>
                <div class="stat-item">
                    <i class="fas fa-envelope"></i>
                    <span>45 сообщений</span>
                </div>
                <div class="stat-item">
                    <i class="fas fa-heart"></i>
                    <span>18 в избранном</span>
                </div>
            </div>
        </div>
    `;
    
    container.innerHTML = accountHTML;
}

async function deleteAccount(accountId) {
    if (!currentUser || !authToken) {
        showToast('❌ Please login to delete accounts');
        return;
    }
    
    console.log('🗑️ Попытка удаления аккаунта:', accountId);
    console.log('👤 Текущий пользователь:', currentUser);
    console.log('🔑 Токен:', authToken ? 'present' : 'missing');
    
    if (!confirm('Are you sure you want to delete this account listing? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/account?id=${accountId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + authToken
            }
        });
        
        console.log('📊 Статус ответа:', response.status);
        
        const result = await response.json();
        console.log('📥 Ответ сервера:', result);
        
        if (response.ok && result.success) {
            showToast('✅ ' + result.message);
            closeAccountDetailsModal();
            
            // Удаляем плитку из DOM
            const accountCard = document.querySelector(`[data-account-id="${accountId}"]`);
            if (accountCard) {
                accountCard.remove();
            }
            
            // Перезагружаем список аккаунтов
            await loadAccounts();
            
        } else {
            showToast('❌ ' + result.message);
        }
    } catch (error) {
        console.error('❌ Ошибка удаления:', error);
        showToast('❌ Error deleting account');
    }
}

function buyAccount(accountId) {
    if (!currentUser) {
        showToast('❌ Please login to buy accounts');
        openLoginModal();
        return;
    }
    
    showToast('🛒 Purchase feature coming soon!');
}

function initializeAccountDetailsModal() {
    const closeBtn = document.getElementById('closeAccountDetails');
    const modal = document.getElementById('accountDetailsModal');
    
    if (closeBtn) {
        closeBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeAccountDetailsModal();
        });
    }
    
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeAccountDetailsModal();
            }
        });
    }
    
    // Закрытие по ESC
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeAccountDetailsModal();
        }
    });
}

function openAccountDetailsModal() {
    const modal = document.getElementById('accountDetailsModal');
    if (modal) modal.classList.add('active');
}

function closeAccountDetailsModal() {
    const modal = document.getElementById('accountDetailsModal');
    if (modal) {
        modal.classList.remove('active');
    }
    currentAccountDetails = null;
}

// Utility functions
function updateUIForLoggedInUser() {
    const userToggle = document.getElementById('userToggle');
    const userName = document.getElementById('userName');
    const userIcon = document.getElementById('userIcon');
    
    if (userToggle && userName && userIcon && currentUser) {
        userName.textContent = currentUser.username;
        userIcon.className = 'fas fa-user-circle';
        
        // Убираем обработчик открытия модалки авторизации
        userToggle.onclick = null;
        
        // Добавляем обработчик для показа/скрытия меню
        userToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            const userMenu = document.getElementById('userMenu');
            const container = this.closest('.user-menu-container');
            container.classList.toggle('active');
        });
        
        // Закрытие меню при клике вне его
        document.addEventListener('click', function() {
            const container = document.querySelector('.user-menu-container');
            if (container) {
                container.classList.remove('active');
            }
        });
    }
}

function logout() {
    currentUser = null;
    authToken = null;
    localStorage.removeItem('currentUser');
    localStorage.removeItem('authToken');
    
    const userToggle = document.getElementById('userToggle');
    const userName = document.getElementById('userName');
    const userIcon = document.getElementById('userIcon');
    
    if (userToggle && userName && userIcon) {
        userName.textContent = 'Войти';
        userIcon.className = 'fas fa-user';
        
        // Возвращаем обработчик для открытия модалки авторизации
        userToggle.onclick = openLoginModal;
        
        const container = document.querySelector('.user-menu-container');
        if (container) {
            container.classList.remove('active');
        }
    }
    
    showToast('✅ Вы успешно вышли из системы');
}
function formatPrice(price) {
    return new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency: 'RUB',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(price);
}
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Toast notification
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    if (toast && toastMessage) {
        toastMessage.textContent = message;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    } else {
        // Fallback if toast elements don't exist
        alert(message);
    }
}

// Utility: Debounce
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Update products list
async function updateProductsList() {
    await loadAccounts();
}