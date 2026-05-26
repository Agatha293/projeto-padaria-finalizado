// Renderiza a lista de itens e cuida do formulário.
(function () {
  "use strict";

  // Ano automático no rodapé
  const anoEl = document.getElementById("ano");
  if (anoEl) anoEl.textContent = new Date().getFullYear();

  // Renderiza cards do cardápio + botão "Adicionar ao carrinho"
  const lista = document.getElementById("lista-itens");
  if (lista && Array.isArray(ITENS)) {
    lista.innerHTML = ITENS.map(function (item, idx) {
      const precoStr = item.preco == null ? "" : String(item.preco);
      const precoNum = parsePreco(precoStr);
      return (
        '<li class="card" data-item-index="' + idx + '">' +
        (item.imagem
          ? '<img src="' + escapar(item.imagem) + '" alt="' + escapar(item.nome) + '" loading="lazy" />'
          : '') +
        '<h3>' + escapar(item.nome) + '</h3>' +
        '<p>' + escapar(item.descricao) + '</p>' +
        '<p class="preco">' + escapar(item.preco) + '</p>' +
        '<button class="btn btn-add-cart" type="button" data-sku="' + idx + '" data-name="' + escapar(item.nome) + '" data-price="' + precoNum + '">Adicionar ao carrinho</button>' +
        '</li>'
      );
    }).join("");
  }

  // ====== Carrinho ======
  const cartOpenBtn = document.getElementById("cart-open");
  const cartDrawer = document.getElementById("cart-drawer");
  const cartOverlay = document.getElementById("cart-overlay");
  const cartCloseBtn = document.getElementById("cart-close");
  const cartItemsEl = document.getElementById("cart-items");
  const cartTotalEl = document.getElementById("cart-total");
  const cartCountEl = document.getElementById("cart-count");
  const cartClearBtn = document.getElementById("cart-clear");
  const cartCheckoutBtn = document.getElementById("cart-checkout");
  const cartStatusEl = document.getElementById("cart-status");

  const STORAGE_KEY = "padaria.cart.v1";

  /** @type {Array<{sku:number, name:string, unitPrice:number, qty:number}>} */
  let cart = loadCart();

  function openCart() {
    if (!cartDrawer) return;
    cartDrawer.hidden = false;
    cartDrawer.dataset.open = "true";
    if (cartOverlay) cartOverlay.hidden = false;
    if (cartOverlay) cartOverlay.removeAttribute("hidden");
    if (cartOpenBtn) cartOpenBtn.setAttribute("aria-expanded", "true");
    renderCart();
  }

  function closeCart() {
    if (!cartDrawer) return;
    cartDrawer.dataset.open = "false";
    cartDrawer.hidden = true;
    if (cartOverlay) {
      cartOverlay.hidden = true;
      cartOverlay.setAttribute("hidden", "");
    }
    if (cartOpenBtn) cartOpenBtn.setAttribute("aria-expanded", "false");
  }

  if (cartOpenBtn) cartOpenBtn.addEventListener("click", openCart);
  if (cartCloseBtn) cartCloseBtn.addEventListener("click", closeCart);
  if (cartOverlay) cartOverlay.addEventListener("click", closeCart);

  if (document) {
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && cartDrawer && cartDrawer.dataset.open === "true") {
        closeCart();
      }
    });
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (_) {
      // ignore
    }
  }

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(function (x) {
          return x && typeof x.sku === "number" && typeof x.name === "string";
        })
        .map(function (x) {
          return {
            sku: x.sku,
            name: x.name,
            unitPrice: Number(x.unitPrice) || 0,
            qty: Math.max(1, Number(x.qty) || 1)
          };
        });
    } catch (_) {
      return [];
    }
  }

  function moneyBRL(n) {
    const v = Number(n) || 0;
    return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  // Converte "R$ 12,00" -> 12.00
  // Converte "R$ 8,00 a cada 100g" -> 8.00
  function parsePreco(precoStr) {
    const s = String(precoStr || "");
    const m = s.match(/R\$\s*([0-9]+(?:[\.,][0-9]{1,2})?)/i);
    if (!m) return 0;
    const num = m[1].replace(".", "").replace(",", ".");
    // ex: 12,00 -> 12.00
    const n = Number(num);
    return Number.isFinite(n) ? n : 0;
  }

  function getCartQty() {
    return cart.reduce(function (acc, it) {
      return acc + (it.qty || 0);
    }, 0);
  }

  function addToCart({ sku, name, unitPrice }) {
    const existing = cart.find(function (x) {
      return x.sku === sku;
    });
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ sku: sku, name: name, unitPrice: unitPrice, qty: 1 });
    }
    saveCart();
    renderCart();
    if (cartStatusEl) {
      cartStatusEl.textContent = "Adicionado: " + name;
    }
  }

  function removeFromCart(sku) {
    cart = cart.filter(function (x) {
      return x.sku !== sku;
    });
    saveCart();
    renderCart();
  }

  function changeQty(sku, delta) {
    cart = cart
      .map(function (x) {
        if (x.sku !== sku) return x;
        return { ...x, qty: Math.max(0, (x.qty || 0) + delta) };
      })
      .filter(function (x) {
        return x.qty > 0;
      });
    saveCart();
    renderCart();
  }

  function renderCart() {
    if (!cartItemsEl || !cartTotalEl) return;

    const total = cart.reduce(function (acc, it) {
      return acc + (it.unitPrice || 0) * (it.qty || 0);
    }, 0);

    if (cartTotalEl) cartTotalEl.textContent = moneyBRL(total);

    const count = getCartQty();
    if (cartCountEl) cartCountEl.textContent = String(count);

    if (cartItemsEl) {
      if (cart.length === 0) {
        cartItemsEl.innerHTML = '<li class="cart-item" style="text-align:center;">Seu carrinho está vazio.</li>';
      } else {
        cartItemsEl.innerHTML = cart
          .map(function (it) {
            return (
              '<li class="cart-item" data-sku="' + it.sku + '">' +
              '<div class="cart-item-head">' +
              '<div>' +
              '<div class="cart-item-name">' + escapar(it.name) + '</div>' +
              '</div>' +
              '<div class="cart-item-price">' + moneyBRL((it.unitPrice || 0) * (it.qty || 0)) + '</div>' +
              '</div>' +
              '<div class="cart-item-meta">' +
              '<div class="cart-qty">' +
              '<button type="button" class="cart-qty-minus" aria-label="Diminuir quantidade">−</button>' +
              '<span class="cart-qty-value" aria-label="Quantidade">' + (it.qty || 0) + '</span>' +
              '<button type="button" class="cart-qty-plus" aria-label="Aumentar quantidade">+</button>' +
              '</div>' +
              '<button type="button" class="cart-item-remove" aria-label="Remover item">Remover</button>' +
              '</div>' +
              '</li>'
            );
          })
          .join("");
      }
    }
  }

  if (cartItemsEl) {
    cartItemsEl.addEventListener("click", function (e) {
      const li = e.target && e.target.closest ? e.target.closest(".cart-item") : null;
      if (!li) return;
      const skuStr = li.getAttribute("data-sku");
      const sku = Number(skuStr);
      if (!Number.isFinite(sku)) return;

      if (e.target.closest && e.target.closest(".cart-qty-plus")) {
        changeQty(sku, 1);
      } else if (e.target.closest && e.target.closest(".cart-qty-minus")) {
        changeQty(sku, -1);
      } else if (e.target.closest && e.target.closest(".cart-item-remove")) {
        removeFromCart(sku);
      }
    });
  }

  if (cartClearBtn) {
    cartClearBtn.addEventListener("click", function () {
      cart = [];
      saveCart();
      renderCart();
      if (cartStatusEl) cartStatusEl.textContent = "Carrinho limpo.";
    });
  }

  if (cartCheckoutBtn) {
    cartCheckoutBtn.addEventListener("click", function () {
      if (cart.length === 0) {
        if (cartStatusEl) cartStatusEl.textContent = "Adicione itens antes de finalizar.";
        return;
      }
      const total = cart.reduce(function (acc, it) {
        return acc + (it.unitPrice || 0) * (it.qty || 0);
      }, 0);
      if (cartStatusEl) cartStatusEl.textContent = "Compra simulada! Total: " + moneyBRL(total);
      cart = [];
      saveCart();
      renderCart();
      closeCart();
    });
  }

  // Delegação de eventos: botão "Adicionar ao carrinho" dentro dos cards
  if (lista) {
    lista.addEventListener("click", function (e) {
      const btn = e.target && e.target.closest ? e.target.closest(".btn-add-cart") : null;
      if (!btn) return;

      const sku = Number(btn.getAttribute("data-sku"));
      const name = btn.getAttribute("data-name") || "Item";
      const unitPrice = Number(btn.getAttribute("data-price")) || 0;

      addToCart({ sku: sku, name: name, unitPrice: unitPrice });
      openCart();
    });
  }

  renderCart();

  // Formulário com validação acessível

  const form = document.querySelector(".form");
  const status = document.getElementById("form-status");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const nome = form.nome.value.trim();
      const email = form.email.value.trim();
      if (!nome || !email) {
        status.textContent = "⚠ Preencha nome e e-mail.";
        status.className = "form-status erro";
        return;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        status.textContent = "⚠ E-mail inválido.";
        status.className = "form-status erro";
        return;
      }
      status.textContent = "✓ Mensagem enviada! Entraremos em contato.";
      status.className = "form-status ok";
      form.reset();
    });
  }

  function escapar(txt) {
    const div = document.createElement("div");
    div.textContent = String(txt == null ? "" : txt);
    return div.innerHTML;
  }
})();
