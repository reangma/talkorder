const express = require('express');
const router = express.Router();
const {AI} = require('../../src/ai');
const {Database} = require('../../src/db');
const config = require('../../src/config');
const axios = require('axios');

router.use(express.json());
router.use(express.urlencoded({ extended: true }));

// 2. 카카오 i 오픈빌더 '스킬' URL에 입력할 엔드포인트
// (예: https://your-domain.com/kakao/ai)
router.get('/', function(req, res) {
    return res.send("test");
});
router.post('/', async (req, res) => {
    const ai = new AI(
        config.api_key
    );
    const db = new Database();
    // (1) req.body: 카카오가 보낸 모든 JSON 데이터가 여기 들어있습니다.
    // console.log(JSON.stringify(req.body, null, 2));

    // (2) "채팅친 내용"을 꺼내는 핵심 코드
    // 카카오가 보낸 JSON 객체 안의 
    // userRequest 라는 객체 안의
    // utterance 라는 값에 사용자의 채팅 내용이 들어있습니다.
    console.log(req.body);
    const userMessage = req.body.userRequest.utterance;
    const bot_id = req.body.bot.id;
    const user_id = req.body.userRequest.user.id;
    const callbackUrl = req.body.userRequest.callbackUrl;

    var service_id = await db.fetchData('service',{
        select: 'service_id',
        andConditions: { bot_id: bot_id.replace('!','').replace(" ","") }
    })
    console.log(service_id)
    service_id = service_id[0].service_id;
    // (3) userMessage 변수에 "채팅친 내용"이 잘 들어갔는지 확인
    console.log(`사용자 메시지: ${userMessage}`);
    
    if(userMessage == "초기화"){
        ai.resetChatHistory(user_id);
        const responseBody = {
        version: "2.0",
        template: {
            outputs: [
                {
                    simpleText: {
                        text: "대화가 초기화되었습니다."
                        }
                    }
                ]
            }
        };
        res.status(200).json(responseBody);
        return;
    }
    else if(userMessage.includes("메뉴")){
        const data = await db.fetchData('menu',{
            select: 'menu_id, name, price',
            andConditions: {
                service_id: service_id
            }
        })
        let menuListText = "현재 제공되는 메뉴는 다음과 같습니다:\n";
        data.forEach(item => {
            menuListText += `- ${item.name}: ${item.price}원\n`;
        });
        const responseBody = {
            version: "2.0",
            template: {
                outputs: [
                    {
                        simpleText: {
                            text: menuListText
                        }
                    }
                ]
            }
        };
        res.status(200).json(responseBody);
        return;
    }
    else{
        res.status(200).json({
            version: "2.0",
            useCallback: true  // <--- 이게 있으면 5초 타임아웃이 무시됩니다.
        });

        //keywords get
        // keywords = ["아이스","아메리카노","아이스 아메리카노", "한잔", "줘"]
        try{
            keywords = await ai.getMenuKeywords(userMessage)
        }catch(err){
            await errorFunction(err, req, res);
            return;
        }
        console.log(keywords);
        //db fetch
        const data = await db.fetchData('menu',{
            select: 'menu_id, name, price',
            andConditions: {
                service_id: service_id
            },
            orLikeConditions: {
                name: keywords
            }
        })
        console.log(data);
        try{
            result = await ai.ask(userMessage, data, user_id)
        }catch(err){
            await errorFunction(err, req, res);
            return;
        }
        console.log(result);
        parsedData = JSON.parse(result);

        let orderToSave = parsedData.orderJson; 
        console.log("파싱된 주문 JSON:", orderToSave);
    // 5. 서버 정보 추가 (AI가 몰랐던 정보)
        if(!(orderToSave === null || orderToSave === undefined)){
            orderToSave.user_id = user_id;
            orderToSave.service_id = service_id;
            console.log(orderToSave);
            const displayOrderId = await db.insertData('order', orderToSave);
            // (4) AI에게 이 userMessage를 보내서 답변을 받습니다. (지금은 테스트 중)
        }
        const aiResponseText = `${parsedData.responseText}`;

        const responseBody = {
            version: "2.0",
            template: {
                outputs: [
                    {
                        simpleText: {
                            text: `${aiResponseText}`
                        }
                    }
                ]
            }
        };
        await axios.post(callbackUrl, responseBody);
        ai.resetChatHistory(user_id);
    }
});

async function errorFunction(err, req, res){
    console.error("치명적 오류 발생:", err);
    const responseBody = {
        version: "2.0",
        template: {
            outputs: [
                {
                    simpleText: {
                        text: "죄송합니다. 오류가 발생하였습니다."
                    }
                }
            ]
        }
    };
    const callbackUrl = req.body.userRequest.callbackUrl;
    await axios.post(callbackUrl, responseBody);
    return;
}
module.exports = router;