
const express = require('express');
const app = express();
const port = 3000; // 서버가 실행될 포트
const {Database} = require('../src/db');
const {AI} = require('../src/ai');
const config = require('../src/config');
const path = require('path');

async function main(){
    const db = new Database();
    const ai = new AI(
        config.api_key
    );

    var service_id = "10000";
    var input = "아이스 아메리카노 1잔에 아이스 라떼 1잔 주문할게요";


    keywords = await ai.getMenuKeywords(input)
    console.log(keywords);
    data = await db.fetchData('menu',{
        select: 'name, price',
        andConditions: {
            service_id: service_id
        },
        orLikeConditions: {
            name: keywords
        }
    })
    console.log(data);

}
main();
