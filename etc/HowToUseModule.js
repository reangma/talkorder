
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
    var input = "아아 2개 주세요";


    keywords = await ai.getMenuKeywords(input)
    console.log(keywords);
    data = await db.fetchData('menu',{
        select: 'menu_id, name, price',
        andConditions: {
            service_id: service_id
        },
        orLikeConditions: {
            name: keywords
        }
    })
    ai.ask(input, data).then(response=>{
        console.log(response.text);
    }).catch(err=>{
        console.error(err);
    });
    console.log(data);

}
main();
