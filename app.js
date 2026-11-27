'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const cart = new Map();
  const money = value => `${Number(value).toLocaleString('ru-RU')} ₽`;

  const cartDrawer = $('#cart-drawer');
  const cartOverlay = $('#cart-overlay');
  const cartItems = $('#cart-items');
  const cartCount = $('#cart-count');
  const cartTotal = $('#cart-total');
  const checkoutForm = $('#checkout-form');
  const pickupTime = $('#pickup-time');
  const modal = $('#info-modal');
  const nav = $('#nav');
  const mobileMenuButton = $('#mobile-menu');

  // Корзина и боковая панель
  function openCart() {
    cartDrawer?.classList.add('open');
    cartOverlay?.classList.add('open');
    document.body.classList.add('overflow-hidden');
  }

  function closeCart() {
    cartDrawer?.classList.remove('open');
    cartOverlay?.classList.remove('open');
    document.body.classList.remove('overflow-hidden');
  }

  function addToCart(product) {
    const current = cart.get(product.id);

    if (current) {
      current.quantity += 1;
    } else {
      cart.set(product.id, { ...product, quantity: 1 });
    }

    renderCart();
  }

  function changeQuantity(id, change) {
    const item = cart.get(id);
    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
      cart.delete(id);
    }

    renderCart();
  }

  function getCartCount() {
    return [...cart.values()].reduce(
      (sum, item) => sum + item.quantity, 0
    );
  }

  function getCartTotal() {
    return [...cart.values()].reduce(
      (sum, item) => sum + item.price * item.quantity, 0
    );
  }

  function createCartItem(item) {
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between gap-4 border-b border-black/10 py-4';

    const info = document.createElement('div');
    info.className = 'min-w-0';

    const name = document.createElement('p');
    name.className = 'font-bold text-sm';
    name.textContent = item.name;

    const price = document.createElement('p');
    price.className = 'text-xs text-gray-500 mt-1';
    price.textContent = `${money(item.price)} за шт.`;

    info.append(name, price);

    const controls = document.createElement('div');
    controls.className = 'flex items-center gap-2 shrink-0';

    const minus = createQuantityButton(
      '−', 'Уменьшить количество', 'decrease', item.id
    );

    const quantity = document.createElement('span');
    quantity.className = 'w-5 text-center text-sm font-bold';
    quantity.textContent = String(item.quantity);

    const plus = createQuantityButton(
      '+', 'Увеличить количество', 'increase', item.id
    );

    const subtotal = document.createElement('span');
    subtotal.className = 'ml-2 min-w-[66px] text-right text-sm font-black';
    subtotal.textContent = money(item.price * item.quantity);

    controls.append(minus, quantity, plus, subtotal);
    row.append(info, controls);

    return row;
  }

  function createQuantityButton(label, ariaLabel, action, id) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className =
      'grid h-7 w-7 place-items-center border border-black text-sm hover:bg-black hover:text-white transition';

    button.textContent = label;
    button.setAttribute('aria-label', ariaLabel);
    button.dataset.action = action;
    button.dataset.id = id;

    return button;
  }

  function renderCart() {
    if (!cartItems || !cartCount || !cartTotal) return;

    const items = [...cart.values()];

    cartItems.replaceChildren();
    cartCount.textContent = String(getCartCount());
    cartTotal.textContent = money(getCartTotal());

    if (items.length === 0) {
      const empty = document.createElement('p');

      empty.className = 'text-sm text-gray-500';
      empty.textContent =
        'Пока здесь пусто. Самое время выбрать любимое.';

      cartItems.append(empty);
      return;
    }

    items.forEach(item => {
      cartItems.append(createCartItem(item));
    });
  }

  // Добавление товаров из карточек меню
  $$('.add-to-cart').forEach(button => {
    button.addEventListener('click', () => {
      const { id, name, price } = button.dataset;
      const numericPrice = Number(price);

      if (!id || !name || !Number.isFinite(numericPrice) ||
          numericPrice <= 0) return;

      addToCart({
        id,
        name,
        price: numericPrice
      });

      const originalText = button.textContent;

      button.textContent = 'Добавлено ✓';
      button.classList.add('bg-[#D85B7D]');

      window.setTimeout(() => {
        button.textContent = originalText;
        button.classList.remove('bg-[#D85B7D]');
      }, 900);
    });
  });

  $('#cart-open')?.addEventListener('click', openCart);
  $('#cart-close')?.addEventListener('click', closeCart);
  cartOverlay?.addEventListener('click', closeCart);

  cartItems?.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const change =
      button.dataset.action === 'increase' ? 1 : -1;

    changeQuantity(button.dataset.id, change);
  });

  // Фильтры меню
  const filterButtons = $$('.filter-btn');
  const menuCards = $$('#menu article[data-category]');

  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter || 'all';

      filterButtons.forEach(item => {
        const active = item === button;

        item.classList.toggle('bg-black', active);
        item.classList.toggle('text-white', active);
        item.classList.toggle('border', !active);
        item.classList.toggle('border-black', !active);

        item.setAttribute('aria-pressed', String(active));
      });

      menuCards.forEach(card => {
        const shouldHide =
          filter !== 'all' &&
          card.dataset.category !== filter;

        card.classList.toggle('hidden', shouldHide);
      });
    });
  });

  // Модальное окно «Подробнее»
  function openModal(title, description) {
    if (!modal) return;

    $('#modal-title').textContent = title || 'BERRYY COFFEE';
    $('#modal-description').textContent = description || '';

    modal.classList.add('open');
    document.body.classList.add('overflow-hidden');

    $('#modal-close')?.focus();
  }

  function closeModal() {
    modal?.classList.remove('open');

    if (!cartDrawer?.classList.contains('open')) {
      document.body.classList.remove('overflow-hidden');
    }
  }

  $$('.details-btn').forEach(button => {
    button.addEventListener('click', () => {
      openModal(
        button.dataset.title,
        button.dataset.description
      );
    });
  });

  $('#modal-close')?.addEventListener('click', closeModal);

  modal?.addEventListener('click', event => {
    if (event.target === modal) {
      closeModal();
    }
  });

  // Мобильная навигация
  mobileMenuButton?.addEventListener('click', () => {
    const isOpening = nav?.classList.contains('hidden');

    nav?.classList.toggle('hidden');

    mobileMenuButton.setAttribute(
      'aria-expanded',
      String(Boolean(isOpening))
    );
  });

  $$('#nav a').forEach(link => {
    link.addEventListener('click', () => {
      if (window.matchMedia('(max-width: 767px)').matches) {
        nav?.classList.add('hidden');

        mobileMenuButton?.setAttribute(
          'aria-expanded',
          'false'
        );
      }
    });
  });

  // Формирование заявки и открытие WhatsApp
  checkoutForm?.addEventListener('submit', event => {
    event.preventDefault();

    if (cart.size === 0) {
      alert('Сначала добавьте товары в корзину.');
      return;
    }

    const selectedTime = pickupTime?.value;

    if (
      !selectedTime ||
      selectedTime < '08:00' ||
      selectedTime > '23:00'
    ) {
      alert('Выберите время готовности с 08:00 до 23:00.');
      pickupTime?.focus();
      return;
    }

    const store =
      $('#pickup-store')?.value || 'Не выбрана';

    const lines = [...cart.values()].map(item =>
      `• ${item.name} × ${item.quantity} — ${money(
        item.price * item.quantity
      )}`
    );

    const message = [
      'Здравствуйте! Хочу оформить предзаказ в BERRYY COFFEE.',
      '',
      ...lines,
      '',
      `Итого: ${money(getCartTotal())}`,
      `Кофейня: Беслан, ${store}`,
      `Время готовности: ${selectedTime}`
    ].join('\n');

    const whatsappUrl =
      `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(
      whatsappUrl,
      '_blank',
      'noopener,noreferrer'
    );
  });

  // Закрытие открытых слоёв клавишей Escape
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;

    closeModal();
    closeCart();

    nav?.classList.add('hidden');

    mobileMenuButton?.setAttribute(
      'aria-expanded',
      'false'
    );
  });

  // Первоначальная отрисовка корзины
  renderCart();

})();