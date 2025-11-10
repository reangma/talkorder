const config = require('./config.json');
const { createClient } = require('@supabase/supabase-js');

class Database {
    constructor() {
        this.supabase = createClient(config.SUPABASE_URL, config.SUPABASE_KEY);
    }

    async insertData(table, data) {
        const { data: insertedData, error } = await this.supabase
            .from(table)
            .insert([data]);
        if (error) {
            throw error;
        }
        return insertedData;
    }
    async fetchData(table, query) {
        console.log("Original Query:", typeof query);
        // Full-Text Search를 위한 쿼리 변환
        query = query.replace(/['&|!():*<>\\]/g, ' ').trim();
        var ftsQuery = query.split(' ')
            .map(term => `'${term}'`)
            .join(' | '); // OR(|)
        console.log("FTS Query:", ftsQuery);

        const { data, error } = await this.supabase
            .from(table)
            .select('*')
            .or(
                "title.fts." + ftsQuery + ",content.fts." + ftsQuery
            )
        if (error) {
            throw error;
        }
        return data;
    }
}
module.exports ={ Database};
if (require.main === module) {
    const requestData = (quest) => {
        const db = new Database();
        db.fetchData('notice', quest).then(data => {

            console.dir(data, { depth: null });
        }).catch(err => {
            console.error('Error:', err);
        });
    }
    input = "2025년도 신규 장학생 선발에 대해 알려줘"
    requestData(input);
    
    // db.insertData('notice', {article_id : 1, title: 'Test', content: 'This is a test notice.'})
    //     .then(data => {
    //         console.log('Inserted Data:', data);
    //         return db.fetchData('notice', {title: 'Test' });
    //     })
    //     .then(data => {
    //         console.log('Fetched Data:', data);
    //     })
    //     .catch(err => {
    //         console.error('Error:', err);
    //     });
}