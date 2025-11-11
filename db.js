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
    async deleteData(table, attribute, value) {
        
        const { data, error } = await this.supabase
            .from(table)
            .delete()
            .eq(attribute, value);
        if (error) {
            throw error;
        }
        return data;
    }
    async fetchData(table, colume, query) {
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
                `${colume}.fts.` + ftsQuery
            )
        if (error) {
            throw error;
        }
        return data;
    }
}
module.exports ={ Database};
if (require.main === module) {
    // code

    async function main() {
        var input = "talk order 에 대해 알려줘"

        const db = new Database();

        // fetch code
        await db.fetchData('service', 'name', input).then(data => {
            console.dir(data, { depth: null });
        }).catch(err => {
            console.error('Error:', err);
        });

        await db.deleteData('service', 'bot_id', 'this is test').then(data=>{
            console.log('Deleted Data:', data);
        }
        ).catch(err=>{
            console.error('Error:', err);
        });

        //insert code
        var data = {name:"이것은 테스트",bot_id:"this is test"}
        await db.insertData('service',data).then(data=>{
            console.log('Inserted Data:', data);
        }).catch(err=>{
            console.error('Error:', err);
        });
    }
    
    main();
    

}