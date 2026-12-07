let draftItems = [];

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function syncCategoryPills(activeCategory) {
  document.querySelectorAll(".category-pill").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.category === activeCategory);
  });
}

function selectCategory(category) {
  const selectEl = document.getElementById("category-select");
  if (selectEl) {
    selectEl.value = category;
  }
  syncCategoryPills(category);
  loadProducts();
}

async function loadProducts() {
  const category = document.getElementById("category-select").value;
  const keyword = document.getElementById("keyword-input").value.trim();

  syncCategoryPills(category);

  const params = new URLSearchParams();
  params.set("active_only", "true");
  if (category && category !== "全部") {
    params.set("category", category);
  }
  if (keyword) {
    params.set("keyword", keyword);
  }

  const grid = document.getElementById("product-grid");
  const countEl = document.getElementById("result-count");
  grid.innerHTML = '<div class="empty-state">載入產品資料中...</div>';
  if (countEl) countEl.textContent = "載入中...";

  try {
    const res = await fetch(`${API_BASE}/api/products?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const products = await res.json();

    if (countEl) {
      countEl.textContent = `共 ${products.length} 項產品`;
    }

    if (!products.length) {
      grid.innerHTML = '<div class="empty-state">找不到符合條件的產品，請嘗試調整分類或關鍵字。</div>';
      return;
    }

    grid.innerHTML = products
      .map(
        (p) => `
        <article class="product-card">
          <div class="product-media">
            <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" />
          </div>
          <div class="product-body">
            <div class="product-meta-row">
              <span class="product-sku">${escapeHtml(p.id)}</span>
              <span class="product-category-tag">${escapeHtml(p.category)}</span>
            </div>
            <h3 class="product-title">${escapeHtml(p.name)}</h3>
            <p class="product-specs">${escapeHtml(p.specs)}</p>
            <div class="product-footer">
              <div class="price-text">NT$ ${Number(p.price).toLocaleString()}</div>
              <div class="card-actions">
                <button
                  type="button"
                  class="btn-secondary js-add-draft"
                  data-id="${escapeHtml(p.id)}"
                  data-name="${escapeHtml(p.name)}"
                  data-price="${Number(p.price)}"
                >加入暫存清單</button>
                <a class="btn-primary-link" href="/inquiry.html?product=${encodeURIComponent(p.id)}">立即詢價</a>
              </div>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  } catch (err) {
    if (countEl) countEl.textContent = "載入失敗";
    grid.innerHTML = `<div class="error-state">載入產品失敗：${escapeHtml(err.message)}</div>`;
  }
}

function addToDraft(id, name, price) {
  draftItems.push({ id, name, price: Number(price) });
  renderDraftList();
}

function removeFromDraft(index) {
  draftItems.splice(index, 1);
  renderDraftList();
}

function clearDraft() {
  draftItems = [];
  renderDraftList();
}

function renderDraftList() {
  const ul = document.getElementById("draft-list");
  const countBadge = document.getElementById("draft-count");
  const summaryEl = document.getElementById("draft-summary");
  const totalEl = document.getElementById("draft-total");
  const actionsEl = document.getElementById("draft-actions");

  if (countBadge) {
    countBadge.textContent = `${draftItems.length} 件`;
  }

  if (!draftItems.length) {
    ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
    if (summaryEl) summaryEl.hidden = true;
    if (actionsEl) actionsEl.hidden = true;
    return;
  }

  const total = draftItems.reduce((sum, item) => sum + Number(item.price), 0);

  ul.innerHTML = draftItems
    .map(
      (item, idx) => `
      <li>
        <div class="draft-item-info">
          <span class="draft-item-name">#${idx + 1} ${escapeHtml(item.name)}</span>
          <span class="draft-item-meta">[${escapeHtml(item.id)}] · NT$ ${Number(item.price).toLocaleString()}</span>
        </div>
        <button
          type="button"
          class="draft-remove-btn"
          data-remove-index="${idx}"
          aria-label="移除 ${escapeHtml(item.name)}"
          title="移除"
        >×</button>
      </li>
    `
    )
    .join("");

  if (summaryEl) summaryEl.hidden = false;
  if (totalEl) totalEl.textContent = `NT$ ${total.toLocaleString()}`;
  if (actionsEl) actionsEl.hidden = false;
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProducts();

  document.getElementById("btn-search").addEventListener("click", loadProducts);
  document.getElementById("category-select").addEventListener("change", loadProducts);

  document.getElementById("keyword-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      loadProducts();
    }
  });

  document.querySelectorAll(".category-pill").forEach((btn) => {
    btn.addEventListener("click", () => selectCategory(btn.dataset.category));
  });

  document.querySelectorAll("[data-category-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectCategory(btn.dataset.categoryJump);
      document.querySelector(".toolbar")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.getElementById("product-grid").addEventListener("click", (e) => {
    const addBtn = e.target.closest(".js-add-draft");
    if (!addBtn) return;
    addToDraft(addBtn.dataset.id, addBtn.dataset.name, addBtn.dataset.price);
  });

  document.getElementById("draft-list").addEventListener("click", (e) => {
    const removeBtn = e.target.closest("[data-remove-index]");
    if (!removeBtn) return;
    removeFromDraft(Number(removeBtn.dataset.removeIndex));
  });

  const clearBtn = document.getElementById("btn-clear-draft");
  if (clearBtn) {
    clearBtn.addEventListener("click", clearDraft);
  }
});
