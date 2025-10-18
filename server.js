// server.js - prosty backend dla projektu kacperopa
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

const CASES_PATH = path.join(__dirname, 'data', 'cases.json');
let cases = [];
try {
  cases = JSON.parse(fs.readFileSync(CASES_PATH, 'utf8'));
} catch (err) {
  console.error('Cannot load cases.json:', err.message);
}

function randInt(n) {
  if (crypto.randomInt) return crypto.randomInt(n);
  const buf = crypto.randomBytes(4);
  const num = buf.readUInt32BE(0);
  return Math.floor(num / (0xffffffff + 1) * n);
}

app.get('/api/cases', (req, res) => {
  res.json({ success: true, cases });
});

app.post('/api/open-case', (req, res) => {
  const { caseId } = req.body;
  if (!caseId) return res.status(400).json({ success: false, error: 'caseId required' });

  const selectedCase = cases.find(c => c.id === caseId || String(c.id) === String(caseId));
  if (!selectedCase) return res.status(404).json({ success: false, error: 'case not found' });

  const pool = [];
  selectedCase.items.forEach(item => {
    const weight = item.weight && Number(item.weight) > 0 ? Number(item.weight) : 1;
    for (let i = 0; i < weight; i++) pool.push(item);
  });

  if (pool.length === 0) return res.status(500).json({ success: false, error: 'case empty' });

  const idx = randInt(pool.length);
  const result = pool[idx];

  res.json({
    success: true,
    caseId: selectedCase.id,
    result: {
      name: result.name,
      rarity: result.rarity || 'common',
      image: result.image
    },
    timestamp: Date.now()
  });
});

// fallback - serve pl.html for unknown routes
app.get('*', (req, res) => {
  const indexPath = path.join(publicDir, 'pl.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.sendFile(path.join(publicDir, 'index.html'));
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});