const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');
const info = db.prepare('PRAGMA table_info(files_related_morphs)').all();
console.log(JSON.stringify(info, null, 2));
db.close();
