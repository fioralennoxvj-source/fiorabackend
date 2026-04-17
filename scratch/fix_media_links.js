const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, '../.tmp/data.db');
const db = new Database(dbPath);

console.log("Starting media link repair script...");

// helper to find draft ID from published ID for a given table
function getDraftId(tableName, publishedId) {
    const row = db.prepare(`SELECT document_id FROM ${tableName} WHERE id = ?`).get(publishedId);
    if (!row) return null;
    const draft = db.prepare(`SELECT id FROM ${tableName} WHERE document_id = ? AND published_at IS NULL`).get(row.document_id);
    return draft ? draft.id : null;
}

const tableMap = {
    'api::product.product': 'products',
    'api::product-variant.product-variant': 'product_variants'
};

const links = db.prepare("SELECT * FROM files_related_mph").all();
console.log(`Found ${links.length} total links in files_related_mph.`);

let fixedCount = 0;
let skippedCount = 0;

db.transaction(() => {
    for (const link of links) {
        const tableName = tableMap[link.related_type];
        if (!tableName) continue;

        // Check if this is a link to a published version
        const entity = db.prepare(`SELECT published_at FROM ${tableName} WHERE id = ?`).get(link.related_id);
        
        if (entity && entity.published_at !== null) {
            // This link is to a published version. We need to ensure it also exists for the draft version.
            const draftId = getDraftId(tableName, link.related_id);
            
            if (draftId && draftId !== link.related_id) {
                // Check if link already exists for draft
                const existing = db.prepare(`
                    SELECT 1 FROM files_related_mph 
                    WHERE file_id = ? AND related_id = ? AND related_type = ? AND field = ?
                `).get(link.file_id, draftId, link.related_type, link.field);

                if (!existing) {
                    db.prepare(`
                        INSERT INTO files_related_mph (file_id, related_id, related_type, field, "order")
                        VALUES (?, ?, ?, ?, ?)
                    `).run(link.file_id, draftId, link.related_type, link.field, link.order);
                    fixedCount++;
                } else {
                    skippedCount++;
                }
            }
        }
    }
})();

console.log(`Done!`);
console.log(`Fixed (added draft links): ${fixedCount}`);
console.log(`Already linked or no draft found: ${skippedCount}`);

db.close();
