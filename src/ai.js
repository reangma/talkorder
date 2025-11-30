
const {googleGenAI, GoogleGenAI} = require('@google/genai');
const {Database} = require('./db');
const config = require('./config.json');
class AI{
    constructor(token){
        this.AIClient = new GoogleGenAI({
            apiKey: token
        });
        this.chatHistory = {};
        //{userId: [{role: 'user'/'assistant', content: '...'}, ...]}

    }
    getMenuKeywords(text){
        return new Promise((resolve, reject)=>{
            this.AIClient.models.generateContent({
                model: 'gemini-2.5-flash',
                contents:`다음 문장에서 데이터베이스를 검색할 키워드를 뽑아줘. 아아 같이 줄인말도 풀어서 작성해줘. 뜨아(뜨거운 아메리카노, 따듯한 아메리카노) 처럼 애매한것들도 모두 출력시켜줘. 초코케이크 같이 붙어 있는 단어도 초코, 케이크도 같이 출력시켜줘. 딸기 라떼 같이 떨어져 있는 단어에서도 붙인 단어도 모두 출력시켜줘. 겹쳐도 돼 매뉴 문장: ${text}`,
                maxOutputTokens: 256,
                config:{
                    systemInstruction: "해당 키워드를 , 로 구분하여 출력해줘."
                }
            }).then(response=>{
                resolve(response.text.split(',').map(item=>item.trim()));
            }).catch(err=>{
                reject(err);
            });
        });
    }

    ask(question, data, userId=null){
        if(userId === null){
            var beforeChat = "";
        }
        else{
            var beforeChat = this.getChatHistory(userId);
        }
        var inputContentData = `이전 대화 : ${beforeChat}\n질문 : ${question}\n관련 데이터: ${JSON.stringify(data)}`;
        return new Promise((resolve, reject)=>{
            this.AIClient.models.generateContent({
                model: 'gemini-2.5-flash',
                contents:inputContentData,
                maxOutputTokens: 1024,
                config:{
                    systemInstruction: config.prompt
                }
            }).then(response=>{
                var result = response.text.replace('```json', '').replace('```','');
                console.log("AI Raw Response:", result);
                this.addChatHistory(userId, 'user', question);
                this.addChatHistory(userId, 'assistant', JSON.parse(result).responseText);
                resolve(result);
            }).catch(err=>{
                reject(err);
            });
        });
    }
    setupChatHistory(userId=null){
        if(userId === null) return;
        if(!this.chatHistory[userId])
            this.chatHistory[userId] = [];
    }
    getChatHistory(userId){
        this.setupChatHistory(userId);
        return this.chatHistory[userId];
    }
    addChatHistory(userId, role, content){
        if(userId === null) return;
        this.setupChatHistory(userId);
        this.chatHistory[userId].push({role, content});
    }
    resetChatHistory(userId){
        this.chatHistory[userId] = [];
    }
}
if (require.main === module) {
    const ai = new AI(
        config.api_key
    );
    text = "2025년도 신규 장학생 선발에 대해 알려줘"
    var db = new Database();
    db.fetchData('notice', text).then(data=>{
        
        ai.ask(text, data).then(response=>{
            console.log(response.text);
        }).catch(err=>{
            console.error(err);
        });
    }).catch(err=>{
        console.error(err);
    });

}
module.exports = {AI};
