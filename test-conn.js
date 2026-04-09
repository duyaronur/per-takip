const { Client } = require('pg');

async function test() {
  const opts = [
    {
      label: 'Pooler TX 6543',
      host: 'aws-0-eu-north-1.pooler.supabase.com', port: 6543,
      user: 'postgres.orvdpxhaaetvlsadkrea', password: 'BP0oKfUVlNXzKdFk',
    },
    {
      label: 'Pooler Session 5432',
      host: 'aws-0-eu-north-1.pooler.supabase.com', port: 5432,
      user: 'postgres.orvdpxhaaetvlsadkrea', password: 'BP0oKfUVlNXzKdFk',
    }
  ];

  for (const o of opts) {
    const client = new Client({ ...o, database: 'postgres', ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 8000 });
    try {
      await client.connect();
      const r = await client.query('SELECT COUNT(*) as cnt FROM users');
      console.log(`✅ ${o.label} WORKS! Users: ${r.rows[0].cnt}`);
      await client.end();
    } catch(e) {
      console.log(`❌ ${o.label}: ${e.message}`);
      try { await client.end(); } catch {}
    }
  }
}
test();
