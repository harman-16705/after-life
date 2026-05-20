import pool from './src/utils/db';

async function checkDb() {
    try {
        const [rows] = await pool.query('SHOW TABLES');
        console.log('Tables:', rows);
        process.exit(0);
    } catch (err) {
        console.error('DB Error:', err);
        process.exit(1);
    }
}

checkDb();
