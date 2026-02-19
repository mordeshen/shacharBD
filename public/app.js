// ===== State =====
let items = [];
let currentCategory = 'gifts';

// ===== DOM Elements =====
const itemsList = document.getElementById('items-list');
const emptyState = document.getElementById('empty-state');
const itemTextInput = document.getElementById('item-text');
const itemAssigneeInput = document.getElementById('item-assignee');
const addBtn = document.getElementById('add-btn');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');
const progressPercent = document.getElementById('progress-percent');
const tabs = document.querySelectorAll('.tab');

// ===== Birthday Countdown =====
function updateCountdown() {
  const birthday = new Date('2026-03-05T00:00:00');
  const now = new Date();
  const diff = birthday - now;

  const el = document.getElementById('countdown');
  if (diff <= 0) {
    el.textContent = '🎂 היום יומהולדת! מזל טוב אליה! 🎂';
    return;
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days === 0) {
    el.textContent = `⏰ עוד ${hours} שעות ליומהולדת!`;
  } else if (days === 1) {
    el.textContent = '⏰ מחר יומהולדת!';
  } else {
    el.textContent = `⏰ עוד ${days} ימים ליומהולדת!`;
  }
}
updateCountdown();
setInterval(updateCountdown, 60000);

// ===== API =====
async function fetchItems() {
  const res = await fetch('/api/items');
  items = await res.json();
  render();
}

async function addItem(text, category, assignee) {
  const res = await fetch('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, category, assignee })
  });
  const newItem = await res.json();
  items.push(newItem);
  render();
  return newItem;
}

async function toggleItem(id) {
  const item = items.find(i => i.id === id);
  if (!item) return;
  const res = await fetch(`/api/items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done: !item.done })
  });
  const updated = await res.json();
  const idx = items.findIndex(i => i.id === id);
  items[idx] = updated;
  render();

  // Check if all items in category are done
  const categoryItems = items.filter(i => i.category === currentCategory);
  if (categoryItems.length > 0 && categoryItems.every(i => i.done)) {
    launchConfetti();
  }
}

async function deleteItem(id) {
  await fetch(`/api/items/${id}`, { method: 'DELETE' });
  items = items.filter(i => i.id !== id);
  render();
}

// ===== Render =====
function render() {
  const filtered = items.filter(i => i.category === currentCategory);

  // Sort: undone first, then done
  filtered.sort((a, b) => {
    if (a.done === b.done) return 0;
    return a.done ? 1 : -1;
  });

  // Update counts
  ['gifts', 'groceries', 'supplies'].forEach(cat => {
    const count = items.filter(i => i.category === cat).length;
    document.getElementById(`count-${cat}`).textContent = count;
  });

  // Update progress
  const total = filtered.length;
  const done = filtered.filter(i => i.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  progressFill.style.width = percent + '%';
  progressText.textContent = `${done} מתוך ${total} הושלמו`;
  progressPercent.textContent = percent + '%';

  // Render items
  if (filtered.length === 0) {
    itemsList.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';

  const categoryEmojis = {
    gifts: '🎁',
    groceries: '🛒',
    supplies: '🎪'
  };

  itemsList.innerHTML = filtered.map(item => `
    <div class="item-card ${item.done ? 'done' : ''}" data-category="${item.category}" data-id="${item.id}">
      <div class="checkbox ${item.done ? 'checked' : ''}" onclick="toggleItem('${item.id}')"></div>
      <div class="item-content">
        <div class="item-text">${escapeHtml(item.text)}</div>
        ${item.assignee ? `<div class="item-assignee">${escapeHtml(item.assignee)}</div>` : ''}
      </div>
      <button class="btn-delete" onclick="deleteItem('${item.id}')" title="מחק">✕</button>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ===== Event Listeners =====

// Tabs
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentCategory = tab.dataset.category;
    render();

    // Update placeholder
    const placeholders = {
      gifts: 'איזו מתנה להביא?',
      groceries: 'מה לקנות?',
      supplies: 'מה צריך להביא?'
    };
    itemTextInput.placeholder = placeholders[currentCategory];
  });
});

// Add item
addBtn.addEventListener('click', handleAdd);
itemTextInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleAdd();
});
itemAssigneeInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleAdd();
});

function handleAdd() {
  const text = itemTextInput.value.trim();
  if (!text) {
    itemTextInput.focus();
    itemTextInput.style.borderColor = '#ff6b6b';
    setTimeout(() => { itemTextInput.style.borderColor = ''; }, 1000);
    return;
  }

  const assignee = itemAssigneeInput.value.trim();
  addItem(text, currentCategory, assignee);
  itemTextInput.value = '';
  itemAssigneeInput.value = '';
  itemTextInput.focus();

  // Fun add animation on button
  addBtn.classList.add('celebrate');
  setTimeout(() => addBtn.classList.remove('celebrate'), 500);
}

// ===== Confetti =====
function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#ff6b9d', '#c44dff', '#4d9fff', '#ffd700', '#4dffc3', '#ff6b6b'];
  const confettiPieces = [];

  for (let i = 0; i < 150; i++) {
    confettiPieces.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      w: Math.random() * 10 + 5,
      h: Math.random() * 6 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: Math.random() * 3 + 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.2,
      drift: (Math.random() - 0.5) * 2
    });
  }

  let frame = 0;
  const maxFrames = 180;

  function animate() {
    if (frame > maxFrames) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    confettiPieces.forEach(p => {
      p.y += p.speed;
      p.x += p.drift;
      p.angle += p.spin;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = frame > maxFrames - 30 ? (maxFrames - frame) / 30 : 1;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });

    frame++;
    requestAnimationFrame(animate);
  }

  animate();
}

// ===== Init =====
fetchItems();

// Resize confetti canvas on window resize
window.addEventListener('resize', () => {
  const canvas = document.getElementById('confetti-canvas');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});
