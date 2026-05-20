import pool from './src/utils/db'; // Adjust path if needed. Wait, this file is in backend/ root?
// Relative path from backend/fix_mem.ts to backend/src/utils/db is ./src/utils/db

const fixSchema = async () => {
    try {
        const connection = await pool.getConnection();
        console.log('Connected to DB');

        await connection.execute('ALTER TABLE memories MODIFY COLUMN file_path VARCHAR(255) NULL');
        console.log('Successfully altered memories table: file_path is now NULLABLE');

        connection.release();
        process.exit(0);
    } catch (error) {
        console.error('Failed to alter schema:', error);
        process.exit(1);
    }
};

fixSchema();
