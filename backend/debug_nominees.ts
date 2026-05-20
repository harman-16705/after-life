import pool from './src/utils/db';

async function checkData() {
    try {
        console.log("--- USERS ---");
        const [users] = await pool.query("SELECT * FROM users");
        console.table(users);

        console.log("\n--- MEMORIES ---");
        const [memories] = await pool.query("SELECT * FROM memories");
        console.table(memories);

        console.log("\n--- NOMINEES ---");
        const [nominees] = await pool.query("SELECT * FROM nominees");
        console.table(nominees);

        console.log("\n--- DEBUG QUERY ---");
        // Test the query used in the controller
        if (users && (users as any[]).length > 0) {
            const userId = (users as any[])[0].user_id;
            console.log(`Testing query for User ID: ${userId}`);
            const [rows] = await pool.execute(
                `SELECT n.name, n.email, n.phone, n.relation, MAX(n.created_at) as created_at
                 FROM nominees n 
                 JOIN memories m ON n.memory_id = m.memory_id 
                 WHERE m.user_id = ?
                 GROUP BY n.email, n.name, n.phone, n.relation`,
                [userId]
            );
            console.table(rows);
        }

    } catch (error) {
        console.error("Error:", error);
    } finally {
        process.exit();
    }
}

checkData();
