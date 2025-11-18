const config = require('./config.json');
const { createClient } = require('@supabase/supabase-js');

class Database {
    constructor() {
        this.supabase = createClient(config.SUPABASE_URL, config.SUPABASE_KEY);
    }

    // Select Data
    // Insert Data
    // data: {column1: value1, column2: value2, ...}
    async insertData(table, data) {
        
        // [핵심] 1. 테이블 이름이 'order'인 경우
        if (table === 'order') {
            console.log("[DB] 'order' 테이블 감지. 트랜잭션(RPC)을 시작합니다.");
            // AI가 생성한 'orderJson'과 'user_id', 'service_id'가 'data'로 넘어와야 함
            return await this._saveOrderTransaction(data);
        } 
        
        // [핵심] 2. 그 외 (menu, service 등) 단순 테이블인 경우
        else {
            console.log(`[DB] '${table}' 테이블에 단순 삽입을 수행합니다.`);
            const { data: insertedData, error } = await this.supabase
                .from(table)
                .insert([data]); // ⬅️ 기존의 단순 삽입 로직
    
            if (error) {
                console.error(`[DB Error] ${table} 삽입 실패:`, error.message);
                throw error;
            }
            return insertedData;
        }
    }
    // Delete Data
    // attribute: column name, value: value to match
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
    // Fetch Data
    //options: {
    //   select: 'column1, column2', // columns to select
    //   andConditions: {columnA: valueA, columnB: valueB}, // AND conditions
    //   orLikeConditions: {columnC: valueC, columnD: valueD} // OR LIKE conditions
    //}
    async fetchData(table,options={}) {
        //option 에서 넣을 수 있는 데이터들
        const {
            select = '*',
            andConditions = {},
            orLikeConditions = {}
        } = options;
        console.log(andConditions, orLikeConditions);
        let queryBuilder = this.supabase
            .from(table)
            .select(select);
        
        // AND 조건
        queryBuilder = queryBuilder.match(andConditions);

        // 4. [OR 조건] 생성 (예: "name.like.%아메%,content.like.%아메%")
        const orStrings = [];
        for (const key in orLikeConditions) {
            if (Object.hasOwnProperty.call(orLikeConditions, key)) {
                const value = orLikeConditions[key];
                if(typeof value === 'object' && Array.isArray(value)){
                    value.forEach(val=>{
                        orStrings.push(`${key}.like.%${val}%`);
                    });
                    continue;
                }
                else{
                    orStrings.push(`${key}.like.%${value}%`);
                }
                // "컬럼.like.%값%" 형식의 문자열 생성 
            }
        }

        // 5. [OR 조건] 쿼리에 추가
        if (orStrings.length > 0) {
            queryBuilder = queryBuilder.or(orStrings.join(',')); // 쉼표로 연결
        }

        // 6. [최종 실행] 조립된 쿼리를 실행
        const { data, error } = await queryBuilder;

        if (error) {
            throw error;
        }
        return data;
    }

    async _saveOrderTransaction(orderData) {
        console.log("[DB] 주문 데이터 트랜잭션 처리 시작:", orderData);
        // (RPC 함수에 전달할 파라미터 이름과 일치시켜야 함)
        const rpcParams = {
            user_id_input: orderData.user_id,
            service_id_input: orderData.service_id,
            total_price_input: orderData.total_price,
            items_input: orderData.items // JSON 배열
        };

        const { data, error } = await this.supabase
            .rpc('create_order_with_items', rpcParams);

        if (error) {
            console.error("Supabase RPC(주문) 오류:", error);
            throw error;
        }
        
        // (SQL 함수가 반환한 "주문 번호" (예: "2025111801")를 반환)
        return data; 
    }
}
    

// ... (fetchData, searchFuzzy 등 다른 메소드들) ...



module.exports ={ Database};
if (require.main === module) {
    (async () => {
        try {
            const db = new Database();
            
            const results = await db.fetchData('menu', {
                select: 'name, price', // name과 price 컬럼만 가져오기
                andConditions: {
                    service_id: 10000 // AND 조건
                },
                orLikeConditions: {
                    name:['아이스아메리카노', '라떼'], // OR LIKE 조건
                }
            });

            console.log('Fetched Data:', results);

        } catch (err) {
            console.error('Error:', err.message);
        }
    })();
}