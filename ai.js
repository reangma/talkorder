const {googleGenAI, GoogleGenAI} = require('@google/genai');
const {Database} = require('./db');
const config = require('./config.json');
class AI{
    constructor(token){
        this.AIClient = new GoogleGenAI({
            apiKey: token
        });

    }
    ask(question, data){
        var inputContentData = `질문 : ${question}\n관련 데이터: ${JSON.stringify(data)}`;
        return new Promise((resolve, reject)=>{
            this.AIClient.models.generateContent({
                model: 'gemini-2.5-flash',
                contents:inputContentData,
                maxOutputTokens: 1024,
                config:{
                    systemInstruction: config.prompt
                }
            }).then(response=>{
                resolve(response);
            }).catch(err=>{
                reject(err);
            });
        });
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