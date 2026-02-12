const { createApp } = Vue;

const STORAGE_USERS = 'shopee-users';
const STORAGE_SESSION = 'shopee-session';

createApp({
  data() {
    return {
      products: [],
      categories: [],
      searchQuery: '',
      selectedCategoryId: 'all',
      sortBy: 'default',
      cart: [],
      showToast: false,
      toastMessage: 'Added to cart!',
      toastTimer: null,
      cartOpen: false,
      // Auth
      currentUser: null,
      authModalOpen: false,
      authMode: 'login', // 'login' | 'register'
      authError: '',
      loginForm: { email: '', password: '' },
      registerForm: { name: '', email: '', password: '', confirmPassword: '' }
    };
  },
  computed: {
    cartCount() {
      return this.cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
    },
    cartTotal() {
      return this.cart.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (item.quantity || 1),
        0
      );
    },
    filteredProducts() {
      let list = this.products;
      if (this.selectedCategoryId && this.selectedCategoryId !== 'all') {
        list = list.filter((p) => (p.categoryId || p.category) === this.selectedCategoryId);
      }
      if (this.searchQuery.trim()) {
        const q = this.searchQuery.trim().toLowerCase();
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.shop && p.shop.toLowerCase().includes(q))
        );
      }
      list = [...list];
      switch (this.sortBy) {
        case 'price_asc':
          list.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
          break;
        case 'price_desc':
          list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
          break;
        case 'rating':
          list.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
          break;
        case 'sold':
          list.sort((a, b) => (Number(b.sold) || 0) - (Number(a.sold) || 0));
          break;
      }
      return list;
    }
  },
  methods: {
    formatPrice(n) {
      return Number(n).toLocaleString();
    },
    onSearch() {},
    addToCart(product) {
      const existing = this.cart.find((item) => item.productId === product.id);
      if (existing) {
        existing.quantity = (existing.quantity || 1) + 1;
      } else {
        this.cart.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: 1
        });
      }
      this.saveCart();
      this.showAddedToast();
    },
    showAddedToast() {
      this.showToastMessage('Added to cart!');
    },
    saveCart() {
      try {
        localStorage.setItem('shopee-cart', JSON.stringify(this.cart));
      } catch (e) {}
    },
    loadCart() {
      try {
        const saved = localStorage.getItem('shopee-cart');
        if (saved) {
          const parsed = JSON.parse(saved);
          this.cart = Array.isArray(parsed) ? parsed : [];
        }
      } catch (e) {
        this.cart = [];
      }
    },
    removeFromCart(item) {
      this.cart = this.cart.filter((i) => i.productId !== item.productId);
      this.saveCart();
    },
    clearCart() {
      this.cart = [];
      this.saveCart();
      this.cartOpen = false;
    },
    async loadProducts() {
      try {
        const res = await fetch('prodcut.json');
        const data = await res.json();
        this.products =
          data.products && data.products.length ? data.products : [FALLBACK_PRODUCT];
      } catch (e) {
        this.products = [FALLBACK_PRODUCT];
      }
    },
    async     loadCategories() {
      try {
        const res = await fetch('category.json');
        const data = await res.json();
        this.categories = (data.categories && data.categories.length) ? data.categories : [];
      } catch (e) {
        this.categories = [];
      }
    },
    loadUser() {
      try {
        const saved = localStorage.getItem(STORAGE_SESSION);
        if (saved) {
          const parsed = JSON.parse(saved);
          this.currentUser = parsed && parsed.email ? parsed : null;
        }
      } catch (e) {
        this.currentUser = null;
      }
    },
    saveSession(user) {
      try {
        if (user) {
          localStorage.setItem(STORAGE_SESSION, JSON.stringify({ email: user.email, name: user.name }));
        } else {
          localStorage.removeItem(STORAGE_SESSION);
        }
      } catch (e) {}
    },
    getUsers() {
      try {
        const saved = localStorage.getItem(STORAGE_USERS);
        const parsed = saved ? JSON.parse(saved) : null;
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    },
    saveUsers(users) {
      try {
        localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
      } catch (e) {}
    },
    openAuthModal(mode) {
      this.authMode = mode || 'login';
      this.authError = '';
      this.loginForm = { email: '', password: '' };
      this.registerForm = { name: '', email: '', password: '', confirmPassword: '' };
      this.authModalOpen = true;
    },
    closeAuthModal() {
      this.authModalOpen = false;
      this.authError = '';
    },
    login() {
      this.authError = '';
      const { email, password } = this.loginForm;
      if (!email.trim() || !password) {
        this.authError = 'Please enter email and password.';
        return;
      }
      const users = this.getUsers();
      const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
      if (!user) {
        this.authError = 'Invalid email or password.';
        return;
      }
      this.currentUser = { email: user.email, name: user.name };
      this.saveSession(this.currentUser);
      this.closeAuthModal();
      this.showToastMessage('Welcome back, ' + user.name + '!');
    },
    register() {
      this.authError = '';
      const { name, email, password, confirmPassword } = this.registerForm;
      if (!name.trim()) {
        this.authError = 'Please enter your name.';
        return;
      }
      if (!email.trim()) {
        this.authError = 'Please enter your email.';
        return;
      }
      if (!password) {
        this.authError = 'Please enter a password.';
        return;
      }
      if (password.length < 6) {
        this.authError = 'Password must be at least 6 characters.';
        return;
      }
      if (password !== confirmPassword) {
        this.authError = 'Passwords do not match.';
        return;
      }
      const users = this.getUsers();
      const exists = users.some(u => u.email.toLowerCase() === email.trim().toLowerCase());
      if (exists) {
        this.authError = 'An account with this email already exists.';
        return;
      }
      const newUser = { name: name.trim(), email: email.trim().toLowerCase(), password };
      users.push(newUser);
      this.saveUsers(users);
      this.currentUser = { email: newUser.email, name: newUser.name };
      this.saveSession(this.currentUser);
      this.closeAuthModal();
      this.showToastMessage('Account created! Welcome, ' + newUser.name + '!');
    },
    logout() {
      this.currentUser = null;
      this.saveSession(null);
      this.showToastMessage('Logged out.');
    },
    showToastMessage(msg) {
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastMessage = msg;
      this.showToast = true;
      this.toastTimer = setTimeout(() => {
        this.showToast = false;
        this.toastMessage = 'Added to cart!';
        this.toastTimer = null;
      }, 2000);
    }
  },
  mounted() {
    this.loadCart();
    this.loadUser();
    this.loadProducts();
    this.loadCategories();
  }
}).mount('#app');
