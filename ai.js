const {googleGenAI, GoogleGenAI} = require('@google/genai');
const config = require('./config.json');
class AI{
    constructor(token){
        this.AIClient = new GoogleGenAI({
            apiKey: token
        });

    }
    ask(question){
        return new Promise((resolve, reject)=>{
            this.AIClient.models.generateContent({
                model: 'gemini-2.5-flash',
                contents:"Who are you?",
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
    ai.ask("Hello, world!").then(response=>{
        console.log(response.text);
    }).catch(err=>{
        console.error(err);
    });

}
module.exports = AI;