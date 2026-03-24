const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Database Setup
const db = new sqlite3.Database(path.join(__dirname, 'pos.db'), (err) => {
    if (err) {
        console.error('Error connecting to database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        
        // Create tables
        db.serialize(() => {
            db.run(`
                CREATE TABLE IF NOT EXISTS transactions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    total REAL NOT NULL,
                    date TEXT NOT NULL
                )
            `);
            
            db.run(`
                CREATE TABLE IF NOT EXISTS items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    transaction_id INTEGER,
                    name TEXT NOT NULL,
                    price REAL NOT NULL,
                    quantity INTEGER NOT NULL,
                    FOREIGN KEY (transaction_id) REFERENCES transactions (id)
                )
            `);
            
            db.run(`
                CREATE TABLE IF NOT EXISTS master_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    price REAL NOT NULL
                )
            `);
        });
    }
});

// Master Items API Routes
app.get('/api/master-items', (req, res) => {
    db.all('SELECT * FROM master_items ORDER BY name ASC', [], (err, rows) => {
        if (err) {
            console.error('Error fetching master items:', err.message);
            return res.status(500).json({ error: 'Failed to fetch items' });
        }
        res.json(rows);
    });
});

app.post('/api/master-items', (req, res) => {
    const { name, price } = req.body;
    if (!name || price === undefined) {
        return res.status(400).json({ error: 'Name and price are required' });
    }
    
    db.run('INSERT INTO master_items (name, price) VALUES (?, ?)', [name, price], function(err) {
        if (err) {
            console.error('Error adding master item:', err.message);
            return res.status(500).json({ error: 'Failed to add item' });
        }
        res.status(201).json({ id: this.lastID, name, price });
    });
});

app.put('/api/master-items/:id', (req, res) => {
    const { name, price } = req.body;
    const { id } = req.params;
    
    if (!name || price === undefined) {
        return res.status(400).json({ error: 'Name and price are required' });
    }
    
    db.run('UPDATE master_items SET name = ?, price = ? WHERE id = ?', [name, price, id], function(err) {
        if (err) {
            console.error('Error updating master item:', err.message);
            return res.status(500).json({ error: 'Failed to update item' });
        }
        if (this.changes === 0) {
             return res.status(404).json({ error: 'Item not found' });
        }
        res.json({ id, name, price });
    });
});

app.delete('/api/master-items/:id', (req, res) => {
    const { id } = req.params;
    
    db.run('DELETE FROM master_items WHERE id = ?', id, function(err) {
         if (err) {
            console.error('Error deleting master item:', err.message);
            return res.status(500).json({ error: 'Failed to delete item' });
        }
        if (this.changes === 0) {
             return res.status(404).json({ error: 'Item not found' });
        }
        res.json({ message: 'Item deleted successfully' });
    });
});

// API Routes
app.post('/checkout', (req, res) => {
    const { items, total } = req.body;
    
    if (!items || items.length === 0 || total === undefined) {
        return res.status(400).json({ error: 'Invalid transaction data' });
    }

    const date = new Date().toISOString();

    db.run('INSERT INTO transactions (total, date) VALUES (?, ?)', [total, date], function(err) {
        if (err) {
            console.error('Error inserting transaction:', err.message);
            return res.status(500).json({ error: 'Failed to save transaction' });
        }

        const transactionId = this.lastID;
        
        // Insert items
        const stmt = db.prepare('INSERT INTO items (transaction_id, name, price, quantity) VALUES (?, ?, ?, ?)');
        
        db.serialize(() => {
            db.run('BEGIN TRANSACTION');
            
            items.forEach((item) => {
                stmt.run([transactionId, item.name, item.price, item.quantity], (err) => {
                    if (err) {
                        console.error('Error inserting item:', err.message);
                    }
                });
            });
            
            stmt.finalize();
            
            db.run('COMMIT', (err) => {
                if (err) {
                     console.error('Error committing transaction:', err.message);
                     return res.status(500).json({ error: 'Failed to complete transaction' });
                }
                res.status(200).json({ message: 'Transaction saved successfully', transactionId: transactionId });
            });
        });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

module.exports = { app, db };
