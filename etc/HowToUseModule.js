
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

    // (수정) DB 스키마에 맞게 '숫자'로, 100000으로 가정
    var service_id = 10000; 
    var input = "아아 2잔, 뜨아 1잔, 라떼 1잔 주세요";
    var userId = "6123"; // (가정) 카톡봇에서 가져온 ID

    // 1. RAG - DB 검색
    const keywords = await ai.getMenuKeywords(input);
    // const keywords = ["아아", "2개", "아이스", "아메리카노"];
    console.log("AI 키워드:", keywords);
    const dbData = await db.fetchData('menu',{
        select: 'menu_id, name, price',
        andConditions: {
            service_id: service_id
        },
        orLikeConditions: {
            name: keywords
        }
    });
    console.log("DB 검색결과:", dbData);

    //2. RAG - AI 생성
    var result = await ai.ask(input, dbData, userId); // (userId 임시 저장용으로 전달)
    console.log("AI 응답(Raw):", result);
    // 3. AI 응답 파싱
    parsedData = JSON.parse(result);
    // parsedData = { responseText: "...", orderJson: { ... } }
    console.log("AI 응답(Parsed):", parsedData);
    console.log("AI 답변 : ", parsedData.responseText);
    // 4. DB 저장을 위한 데이터 조립
    // [수정 - Bug 2] 'parsedData' 전체가 아닌 'parsedData.orderJson'을 사용
    let orderToSave = parsedData.orderJson; 

    // 5. 서버 정보 추가 (AI가 몰랐던 정보)
    if(!(orderToSave === null || orderToSave === undefined)){
        orderToSave.user_id = userId;
        orderToSave.service_id = service_id;
    }
    
    // 6. DB에 'order' 저장
    // [수정] RPC 함수 파라미터에 맞게 'orderToSave' 객체를 전달
    const displayOrderId = await db.insertData('order', orderToSave);
    
    console.log("DB 저장 성공! 주문번호:", displayOrderId);
}
main()
// main().catch(err => {
//     // [수정] 비동기 오류를 잡기 위해 .catch() 추가
//     console.error("Main 함수 실행 중 치명적 오류:", err);
// });