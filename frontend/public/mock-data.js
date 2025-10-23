// Mock data for games and products
const MOCK_GAMES = [
    {
        id: 1,
        name: 'Fortnite',
        icon: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=100&h=100&fit=crop',
        offers: 342
    },
    {
        id: 2,
        name: 'CS2',
        icon: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=100&h=100&fit=crop',
        offers: 521
    },
    {
        id: 3,
        name: 'Valorant',
        icon: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=100&h=100&fit=crop',
        offers: 289
    },
    {
        id: 4,
        name: 'GTA V',
        icon: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=100&h=100&fit=crop',
        offers: 198
    },
    {
        id: 5,
        name: 'Roblox',
        icon: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=100&h=100&fit=crop',
        offers: 456
    },
    {
        id: 6,
        name: 'Minecraft',
        icon: 'https://images.unsplash.com/photo-1580234811497-9df7fd2f357e?w=100&h=100&fit=crop',
        offers: 387
    },
    {
        id: 7,
        name: 'League of Legends',
        icon: 'https://images.unsplash.com/photo-1560419015-7c427e8ae5ba?w=100&h=100&fit=crop',
        offers: 412
    },
    {
        id: 8,
        name: 'Apex Legends',
        icon: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=100&h=100&fit=crop',
        offers: 234
    }
];

const MOCK_PRODUCTS = [
    {
        id: 1,
        title: 'Rare Skull Trooper Skin Account',
        game: 'Fortnite',
        gameId: 1,
        type: 'accounts',
        price: 89.99,
        seller: 'ProGamer123',
        image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=300&fit=crop',
        date: new Date('2025-01-15')
    },
    {
        id: 2,
        title: '1000 V-Bucks Gift Card',
        game: 'Fortnite',
        gameId: 1,
        type: 'currency',
        price: 7.99,
        seller: 'VBucksDealer',
        image: 'https://images.unsplash.com/photo-1556438064-2d7646166914?w=400&h=300&fit=crop',
        date: new Date('2025-01-16')
    },
    {
        id: 3,
        title: 'Dragon Lore AWP Skin',
        game: 'CS2',
        gameId: 2,
        type: 'items',
        price: 1299.99,
        seller: 'SkinTrader',
        image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400&h=300&fit=crop',
        date: new Date('2025-01-17')
    },
    {
        id: 4,
        title: 'Prime Account with 50+ Skins',
        game: 'CS2',
        gameId: 2,
        type: 'accounts',
        price: 149.99,
        seller: 'CSGOSeller',
        image: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=400&h=300&fit=crop',
        date: new Date('2025-01-14')
    },
    {
        id: 5,
        title: 'Radiant Rank Boost',
        game: 'Valorant',
        gameId: 3,
        type: 'boosting',
        price: 199.99,
        seller: 'BoostMaster',
        image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&h=300&fit=crop',
        date: new Date('2025-01-18')
    },
    {
        id: 6,
        title: 'Prime Vandal + Knife Account',
        game: 'Valorant',
        gameId: 3,
        type: 'accounts',
        price: 79.99,
        seller: 'ValSkins',
        image: 'https://images.unsplash.com/photo-1560419015-7c427e8ae5ba?w=400&h=300&fit=crop',
        date: new Date('2025-01-13')
    },
    {
        id: 7,
        title: '10 Million GTA$ Money Drop',
        game: 'GTA V',
        gameId: 4,
        type: 'currency',
        price: 24.99,
        seller: 'GTACash',
        image: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&h=300&fit=crop',
        date: new Date('2025-01-12')
    },
    {
        id: 8,
        title: 'Modded Account Rank 500+',
        game: 'GTA V',
        gameId: 4,
        type: 'accounts',
        price: 49.99,
        seller: 'GTAMods',
        image: 'https://images.unsplash.com/photo-1580234811497-9df7fd2f357e?w=400&h=300&fit=crop',
        date: new Date('2025-01-11')
    },
    {
        id: 9,
        title: '10,000 Robux Package',
        game: 'Roblox',
        gameId: 5,
        type: 'currency',
        price: 99.99,
        seller: 'RobuxShop',
        image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=400&h=300&fit=crop',
        date: new Date('2025-01-10')
    },
    {
        id: 10,
        title: 'Premium Account with Items',
        game: 'Roblox',
        gameId: 5,
        type: 'accounts',
        price: 34.99,
        seller: 'RobloxPro',
        image: 'https://images.unsplash.com/photo-1614854262318-831574f15f1f?w=400&h=300&fit=crop',
        date: new Date('2025-01-09')
    },
    {
        id: 11,
        title: 'Rare Diamond Pickaxe Account',
        game: 'Minecraft',
        gameId: 6,
        type: 'accounts',
        price: 29.99,
        seller: 'MinecraftSeller',
        image: 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400&h=300&fit=crop',
        date: new Date('2025-01-08')
    },
    {
        id: 12,
        title: 'Diamond Gear Full Set',
        game: 'Minecraft',
        gameId: 6,
        type: 'items',
        price: 14.99,
        seller: 'MCItems',
        image: 'https://images.unsplash.com/photo-1580234811497-9df7fd2f357e?w=400&h=300&fit=crop',
        date: new Date('2025-01-07')
    },
    {
        id: 13,
        title: 'Challenger Rank Account',
        game: 'League of Legends',
        gameId: 7,
        type: 'accounts',
        price: 299.99,
        seller: 'LOLAccounts',
        image: 'https://images.unsplash.com/photo-1560419015-7c427e8ae5ba?w=400&h=300&fit=crop',
        date: new Date('2025-01-06')
    },
    {
        id: 14,
        title: 'Elo Boost to Diamond',
        game: 'League of Legends',
        gameId: 7,
        type: 'boosting',
        price: 149.99,
        seller: 'BoostLOL',
        image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=300&fit=crop',
        date: new Date('2025-01-05')
    },
    {
        id: 15,
        title: 'Heirloom Wraith Knife Account',
        game: 'Apex Legends',
        gameId: 8,
        type: 'accounts',
        price: 179.99,
        seller: 'ApexSeller',
        image: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=400&h=300&fit=crop',
        date: new Date('2025-01-04')
    },
    {
        id: 16,
        title: 'Apex Coins 4350 Pack',
        game: 'Apex Legends',
        gameId: 8,
        type: 'currency',
        price: 39.99,
        seller: 'ApexCoins',
        image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&h=300&fit=crop',
        date: new Date('2025-01-03')
    },
    {
        id: 17,
        title: 'Legendary Battle Pass Account',
        game: 'Fortnite',
        gameId: 1,
        type: 'accounts',
        price: 44.99,
        seller: 'FortnitePro',
        image: 'https://images.unsplash.com/photo-1614854262318-831574f15f1f?w=400&h=300&fit=crop',
        date: new Date('2025-01-02')
    },
    {
        id: 18,
        title: 'Butterfly Knife Fade',
        game: 'CS2',
        gameId: 2,
        type: 'items',
        price: 899.99,
        seller: 'KnifeSeller',
        image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=400&h=300&fit=crop',
        date: new Date('2025-01-01')
    }
];

// Make data globally available
window.MOCK_GAMES = MOCK_GAMES;
window.MOCK_PRODUCTS = MOCK_PRODUCTS;