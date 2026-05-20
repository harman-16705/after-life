import pool from './src/utils/db';

async function migrate() {
    try {
        console.log('Adding columns to nominees table...');
        await pool.query('ALTER TABLE nominees ADD COLUMN aadhar_encrypted VARCHAR(512), ADD COLUMN iv VARCHAR(255)');
        console.log('Columns added successfully.');
        process.exit(0);
    } catch (err: any) {
        if (err.code === 'ER_DUP_FIELDNAME') {
            console.log('Columns already exist.');
            process.exit(0);
        }
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
