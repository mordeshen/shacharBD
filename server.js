const express = require('express');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'items.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure data directory and file exist
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'));
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

function readItems() {
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}

function writeItems(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2));
}

// Get all items
app.get('/api/items', (req, res) => {
  res.json(readItems());
});

// Add item
app.post('/api/items', (req, res) => {
  const { text, category, assignee } = req.body;
  if (!text || !category) {
    return res.status(400).json({ error: 'text and category are required' });
  }
  const items = readItems();
  const newItem = {
    id: uuidv4(),
    text,
    category,
    assignee: assignee || '',
    done: false,
    createdAt: new Date().toISOString()
  };
  items.push(newItem);
  writeItems(items);
  res.status(201).json(newItem);
});

// Update item
app.put('/api/items/:id', (req, res) => {
  const items = readItems();
  const index = items.findIndex(i => i.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'not found' });
  items[index] = { ...items[index], ...req.body, id: req.params.id };
  writeItems(items);
  res.json(items[index]);
});

// Delete item
app.delete('/api/items/:id', (req, res) => {
  let items = readItems();
  items = items.filter(i => i.id !== req.params.id);
  writeItems(items);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
