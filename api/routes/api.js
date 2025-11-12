const express = require('express');
const router = express.Router();

router.use(express.json());
router.use(express.urlencoded({ extended: true }));

// 2. 카카오 i 오픈빌더 '스킬' URL에 입력할 엔드포인트
// (예: https://your-domain.com/kakao/ai)
router.get('/', function(req, res) {
    return res.send("test");
});
router.post('/', (req, res) => {
    
    // (1) req.body: 카카오가 보낸 모든 JSON 데이터가 여기 들어있습니다.
    // console.log(JSON.stringify(req.body, null, 2));

    // (2) "채팅친 내용"을 꺼내는 핵심 코드
    // 카카오가 보낸 JSON 객체 안의 
    // userRequest 라는 객체 안의
    // utterance 라는 값에 사용자의 채팅 내용이 들어있습니다.
    console.log(req.body);
    const userMessage = req.body.userRequest.utterance;

    // (3) userMessage 변수에 "채팅친 내용"이 잘 들어갔는지 확인
    console.log(`사용자 메시지: ${userMessage}`);

    // (4) AI에게 이 userMessage를 보내서 답변을 받습니다. (지금은 테스트 중)
    const aiResponseText = `"${userMessage}" 라고 하셨군요!`;

    // (5) 최종 응답을 만듭니다.
    const responseBody = {
        version: "2.0",
        template: {
            outputs: [
                {
                    simpleText: {
                        text: aiResponseText
                    }
                }
            ]
        }
    };

    // (6) 카카오 서버로 응답을 돌려줍니다.
    res.status(200).json(responseBody);
});

module.exports = router;