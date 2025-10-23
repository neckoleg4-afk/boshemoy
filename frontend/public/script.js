// Global state
let currentProducts = [];
let filteredProducts = [];
let selectedGame = null;
let currentUser = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    currentProducts = window.MOCK_PRODUCTS;
    filteredProducts = [...currentProducts];
    
    renderGameCategories();
    renderProducts();
    attachEventListeners();
    
    // Check if user is logged in
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        updateUIForLoggedInUser();
    }
}

// Render game categories
function renderGameCategories() {
    const container = document.getElementById('gameCategories');
    const gamesHTML = window.MOCK_GAMES.map(game => `
        <div class="game-category" data-game-id="${game.id}">
            <img src="${game.icon}" alt="${game.name}" class="game-icon">
            <div class="game-info">
                <div class="game-name">${game.name}</div>
                <div class="game-count">${game.offers} offers</div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = gamesHTML;
}

// Render products
function renderProducts() {
    const container = document.getElementById('productsGrid');
    const noResults = document.getElementById('noResults');
    
    if (filteredProducts.length === 0) {
        container.style.display = 'none';
        noResults.style.display = 'block';
        return;
    }
    
    container.style.display = 'grid';
    noResults.style.display = 'none';
    
    const productsHTML = filteredProducts.map(product => `
        <div class="product-card" data-product-id="${product.id}">
            <div class="product-image">
                <img src="${product.image}" alt="${product.title}">
                <span class="product-badge">${product.type}</span>
            </div>
            <div class="product-info">
                <div class="product-game">${product.game}</div>
                <div class="product-title">${product.title}</div>
                <div class="product-footer">
                    <div class="product-seller">
                        <div class="seller-avatar">${product.seller.charAt(0).toUpperCase()}</div>
                        <div class="seller-name">${product.seller}</div>
                    </div>
                    <div class="product-price">$${product.price.toFixed(2)}</div>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = productsHTML;
}

// Event listeners
function attachEventListeners() {
    // Game category selection
    document.querySelectorAll('.game-category').forEach(category => {
        category.addEventListener('click', function() {
            const gameId = parseInt(this.dataset.gameId);
            
            // Toggle active state
            document.querySelectorAll('.game-category').forEach(c => c.classList.remove('active'));
            
            if (selectedGame === gameId) {
                selectedGame = null;
            } else {
                selectedGame = gameId;
                this.classList.add('active');
            }
            
            applyFilters();
        });
    });
    
    // Search
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', debounce(function(e) {
        applyFilters();
    }, 300));
    
    // Sort
    document.getElementById('sortSelect').addEventListener('change', function() {
        sortProducts(this.value);
        renderProducts();
    });
    
    // Apply filters button
    document.getElementById('applyFilters').addEventListener('click', applyFilters);
    
    // Login modal
    document.getElementById('loginBtn').addEventListener('click', openLoginModal);
    document.getElementById('closeModal').addEventListener('click', closeLoginModal);
    
    // Auth tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabType = this.dataset.tab;
            switchAuthTab(tabType);
        });
    });
    
    // Auth forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    
    // Sell button
    document.getElementById('sellBtn').addEventListener('click', function(e) {
        e.preventDefault();
        if (!currentUser) {
            openLoginModal();
            showToast('Please login to start selling');
        } else {
            showToast('Sell feature coming soon!');
        }
    });
    
    // Close modal on outside click
    document.getElementById('loginModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeLoginModal();
        }
    });
}

// Filter products
function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const minPrice = parseFloat(document.getElementById('minPrice').value) || 0;
    const maxPrice = parseFloat(document.getElementById('maxPrice').value) || Infinity;
    
    // Get selected offer types
    const selectedTypes = [];
    document.querySelectorAll('.filter-checkbox input:checked').forEach(checkbox => {
        selectedTypes.push(checkbox.value);
    });
    
    filteredProducts = currentProducts.filter(product => {
        // Game filter
        if (selectedGame && product.gameId !== selectedGame) {
            return false;
        }
        
        // Search filter
        if (searchTerm && !product.title.toLowerCase().includes(searchTerm) && 
            !product.game.toLowerCase().includes(searchTerm)) {
            return false;
        }
        
        // Price filter
        if (product.price < minPrice || product.price > maxPrice) {
            return false;
        }
        
        // Type filter
        if (selectedTypes.length > 0 && !selectedTypes.includes(product.type)) {
            return false;
        }
        
        return true;
    });
    
    renderProducts();
}

// Sort products
function sortProducts(sortType) {
    switch(sortType) {
        case 'price-low':
            filteredProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredProducts.sort((a, b) => b.price - a.price);
            break;
        case 'popular':
            filteredProducts.sort((a, b) => b.id - a.id);
            break;
        case 'newest':
        default:
            filteredProducts.sort((a, b) => b.date - a.date);
            break;
    }
}

// Modal functions
function openLoginModal() {
    document.getElementById('loginModal').classList.add('active');
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('active');
}

function switchAuthTab(tabType) {
    // Update tabs
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.tab === tabType);
    });
    
    // Update forms
    document.getElementById('loginForm').style.display = tabType === 'login' ? 'block' : 'none';
    document.getElementById('registerForm').style.display = tabType === 'register' ? 'block' : 'none';
}

// Authentication handlers
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    // Mock login - in real app, this would call an API
    if (email && password) {
        currentUser = {
            email: email,
            username: email.split('@')[0],
            id: Date.now()
        };
        
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateUIForLoggedInUser();
        closeLoginModal();
        showToast('Login successful!');
        
        // Reset form
        e.target.reset();
    }
}

function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    
    if (password !== confirmPassword) {
        showToast('Passwords do not match!');
        return;
    }
    
    // Mock registration - in real app, this would call an API
    if (username && email && password) {
        currentUser = {
            email: email,
            username: username,
            id: Date.now()
        };
        
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        updateUIForLoggedInUser();
        closeLoginModal();
        showToast('Account created successfully!');
        
        // Reset form
        e.target.reset();
    }
}

function updateUIForLoggedInUser() {
    const loginBtn = document.getElementById('loginBtn');
    loginBtn.innerHTML = `
        <i class="fas fa-user-circle"></i>
        ${currentUser.username}
    `;
    loginBtn.onclick = function(e) {
        e.preventDefault();
        if (confirm('Do you want to logout?')) {
            logout();
        }
    };
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    
    const loginBtn = document.getElementById('loginBtn');
    loginBtn.innerHTML = `
        <i class="fas fa-user"></i>
        Login
    `;
    loginBtn.onclick = openLoginModal;
    
    showToast('Logged out successfully!');
}

// Toast notification
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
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