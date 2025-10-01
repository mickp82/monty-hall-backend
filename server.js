const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const dbPath = path.join(__dirname, 'data', 'stats.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      totalGames INTEGER,
      wins INTEGER,
      losses INTEGER,
      switchWins INTEGER,
      stayWins INTEGER
    )
  `);
  db.get("SELECT COUNT(*) AS count FROM stats", (err, row) => {
    if (err) console.error(err);
    if (!row || row.count === 0) {
      db.run("INSERT INTO stats (totalGames, wins, losses, switchWins, stayWins) VALUES (0,0,0,0,0)");
    }
  });
});

app.get('/stats', (req, res) => {
  db.get("SELECT * FROM stats LIMIT 1", (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row || {});
  });
});

app.post('/stats', (req, res) => {
  const { win, switched } = req.body;
  db.get("SELECT * FROM stats LIMIT 1", (err, row) => {
    if (err) return res.status(500).json({ error: err.message });

    let { totalGames = 0, wins = 0, losses = 0, switchWins = 0, stayWins = 0, id } = row || {};
    totalGames++;
    if (win) wins++; else losses++;
    if (win && switched) switchWins++;
    if (win && !switched) stayWins++;

    db.run(
      "UPDATE stats SET totalGames=?, wins=?, losses=?, switchWins=?, stayWins=? WHERE id=?",
      [totalGames, wins, losses, switchWins, stayWins, id],
      function(updateErr) {
        if (updateErr) return res.status(500).json({ error: updateErr.message });
        res.json({ totalGames, wins, losses, switchWins, stayWins });
      }
    );
  });
});

app.post('/reset', (req, res) => {
  db.run("UPDATE stats SET totalGames=0, wins=0, losses=0, switchWins=0, stayWins=0 WHERE id=1", function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Stats reset" });
  });
});

app.listen(4000, () => console.log('Backend listening on 4000'));
