const sql = require('msnodesqlv8');

const drivers = [
  'ODBC Driver 18 for SQL Server',
  'ODBC Driver 17 for SQL Server',
  'SQL Server',
];

function tryNext(i) {
  if (i >= drivers.length) {
    console.error('none worked');
    process.exit(1);
  }
  const d = drivers[i];
  const cs = `Driver={${d}};Server=(localdb)\\MSSQLLocalDB;Database=lrp_revenue;Trusted_Connection=Yes;TrustServerCertificate=Yes;`;
  console.log('trying', d);
  sql.open(cs, (err, conn) => {
    if (err) {
      console.error('fail', d, err.message);
      return tryNext(i + 1);
    }
    conn.query('SELECT DB_NAME() as db', (e, r) => {
      if (e) {
        console.error(e);
        process.exit(1);
      }
      console.log('OK', d, r);
      conn.close(() => process.exit(0));
    });
  });
}

tryNext(0);
