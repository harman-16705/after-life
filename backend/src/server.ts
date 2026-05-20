import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import pool from './utils/db';

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey_change_me';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || '12345678901234567890123456789012'; // Must be 32 bytes

// Middlewares
app.use(express.json());
app.use(cors({ origin: '*' }));
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan('dev'));

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Multer Setup for File Uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Crypto Helpers for Aadhar
function encryptAadhar(text: string): { encrypted: string; iv: string } {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return {
        encrypted: encrypted.toString('hex'),
        iv: iv.toString('hex')
    };
}

function decryptAadhar(encryptedText: string, ivHex: string): string {
    try {
        const iv = Buffer.from(ivHex, 'hex');
        const encryptedTextBuffer = Buffer.from(encryptedText, 'hex');
        const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
        let decrypted = decipher.update(encryptedTextBuffer);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (err) {
        console.error('Decryption failed:', err);
        return 'Decryption Error';
    }
}

// Authentication Middleware
const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Authentication token required' });
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// ================= AUTH ROUTES =================

// Register User
app.post('/api/auth/register', async (req: any, res: any) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Check if user already exists
        const [existingUser]: any = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUser.length > 0) {
            return res.status(400).json({ message: 'Email already in use' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert user
        const [result]: any = await pool.execute(
            'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
            [name, email, hashedPassword]
        );

        const userId = result.insertId;
        const token = jwt.sign({ userId, name, email }, JWT_SECRET, { expiresIn: '7d' });

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: { userId, name, email }
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Login User
app.post('/api/auth/login', async (req: any, res: any) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        // Find user
        const [users]: any = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const user = users[0];

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ userId: user.user_id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            message: 'Logged in successfully',
            token,
            user: { userId: user.user_id, name: user.name, email: user.email }
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get User Profile
app.get('/api/auth/me', authenticateToken, async (req: any, res: any) => {
    try {
        const [users]: any = await pool.execute('SELECT user_id, name, email, created_at FROM users WHERE user_id = ?', [req.user.userId]);
        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(users[0]);
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ================= MEMORIES ROUTES =================

// Get all memories
app.get('/api/memories', authenticateToken, async (req: any, res: any) => {
    try {
        const userId = req.user.userId;
        const [memories]: any = await pool.execute(
            `SELECT m.*, COUNT(n.nominee_id) as nominees_count 
             FROM memories m 
             LEFT JOIN nominees n ON m.memory_id = n.memory_id 
             WHERE m.user_id = ? 
             GROUP BY m.memory_id
             ORDER BY m.created_at DESC`,
            [userId]
        );
        res.json(memories);
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create new memory
app.post('/api/memories', authenticateToken, upload.single('file'), async (req: any, res: any) => {
    try {
        const userId = req.user.userId;
        const { title, description } = req.body;
        
        if (!title || !description) {
            return res.status(400).json({ message: 'Title and description are required' });
        }

        const filePath = req.file ? `/uploads/${req.file.filename}` : null;

        const [result]: any = await pool.execute(
            'INSERT INTO memories (user_id, title, description, file_path) VALUES (?, ?, ?, ?)',
            [userId, title, description, filePath]
        );

        const memoryId = result.insertId;
        res.status(201).json({
            message: 'Memory created successfully',
            memory: {
                memory_id: memoryId,
                user_id: userId,
                title,
                description,
                file_path: filePath,
                nominees_count: 0
            }
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Delete memory
app.delete('/api/memories/:id', authenticateToken, async (req: any, res: any) => {
    try {
        const userId = req.user.userId;
        const memoryId = req.params.id;

        // Verify ownership
        const [memories]: any = await pool.execute(
            'SELECT * FROM memories WHERE memory_id = ? AND user_id = ?',
            [memoryId, userId]
        );

        if (memories.length === 0) {
            return res.status(404).json({ message: 'Memory not found or unauthorized' });
        }

        const memory = memories[0];

        // Delete file if exists
        if (memory.file_path) {
            const fullPath = path.join(__dirname, '..', memory.file_path);
            if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
            }
        }

        // Delete memory (nominees will cascade delete due to foreign key constraint)
        await pool.execute('DELETE FROM memories WHERE memory_id = ?', [memoryId]);

        res.json({ message: 'Memory deleted successfully' });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ================= NOMINEES ROUTES =================

// Get all nominees for user
app.get('/api/nominees', authenticateToken, async (req: any, res: any) => {
    try {
        const userId = req.user.userId;
        
        // Execute the exact query from debug_nominees
        const [rows]: any = await pool.execute(
            `SELECT n.nominee_id, n.memory_id, n.name, n.email, n.phone, n.relation, 
                    n.aadhar_encrypted, n.iv, n.created_at, m.title as memory_title
             FROM nominees n 
             JOIN memories m ON n.memory_id = m.memory_id 
             WHERE m.user_id = ?
             ORDER BY n.created_at DESC`,
            [userId]
        );

        // Decrypt Aadhar numbers
        const decryptedRows = rows.map((row: any) => {
            let aadhar = '';
            if (row.aadhar_encrypted && row.iv) {
                aadhar = decryptAadhar(row.aadhar_encrypted, row.iv);
            }
            return {
                nominee_id: row.nominee_id,
                memory_id: row.memory_id,
                memory_title: row.memory_title,
                name: row.name,
                email: row.email,
                phone: row.phone,
                relation: row.relation,
                aadhar: aadhar,
                created_at: row.created_at
            };
        });

        res.json(decryptedRows);
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Create nominee
app.post('/api/nominees', authenticateToken, async (req: any, res: any) => {
    try {
        const userId = req.user.userId;
        const { memory_id, name, email, phone, relation, aadhar } = req.body;

        if (!memory_id || !name || !email || !phone || !relation) {
            return res.status(400).json({ message: 'All fields except Aadhar are required' });
        }

        // Verify memory belongs to user
        const [memories]: any = await pool.execute(
            'SELECT * FROM memories WHERE memory_id = ? AND user_id = ?',
            [memory_id, userId]
        );

        if (memories.length === 0) {
            return res.status(404).json({ message: 'Memory not found or unauthorized' });
        }

        // Encrypt Aadhar if provided
        let aadhar_encrypted = null;
        let iv = null;
        if (aadhar) {
            const encryptedData = encryptAadhar(aadhar);
            aadhar_encrypted = encryptedData.encrypted;
            iv = encryptedData.iv;
        }

        const [result]: any = await pool.execute(
            `INSERT INTO nominees (memory_id, name, email, phone, relation, aadhar_encrypted, iv) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [memory_id, name, email, phone, relation, aadhar_encrypted, iv]
        );

        res.status(201).json({
            message: 'Nominee created successfully',
            nominee: {
                nominee_id: result.insertId,
                memory_id,
                name,
                email,
                phone,
                relation,
                aadhar: aadhar || ''
            }
        });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Delete nominee
app.delete('/api/nominees/:id', authenticateToken, async (req: any, res: any) => {
    try {
        const userId = req.user.userId;
        const nomineeId = req.params.id;

        // Verify that this nominee belongs to a memory owned by the user
        const [nominees]: any = await pool.execute(
            `SELECT n.* FROM nominees n
             JOIN memories m ON n.memory_id = m.memory_id
             WHERE n.nominee_id = ? AND m.user_id = ?`,
            [nomineeId, userId]
        );

        if (nominees.length === 0) {
            return res.status(404).json({ message: 'Nominee not found or unauthorized' });
        }

        await pool.execute('DELETE FROM nominees WHERE nominee_id = ?', [nomineeId]);

        res.json({ message: 'Nominee deleted successfully' });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
