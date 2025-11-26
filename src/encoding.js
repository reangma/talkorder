const bcrypt = require("bcrypt");

class encoding{
    constructor(){

    }
    async encode(data){
        const salt = bcrypt.genSaltSync(10);
        const hash = bcrypt.hashSync(data, salt);
        return hash
    }

    async check(coded_data, origin_data){
        console.log(coded_data, origin_data)
        return await bcrypt.compare(origin_data, coded_data)
    }
}
if (require.main == module){
    (async ()=>{
        code = new encoding()
        temp = await code.encode("test");
        console.log(await code.check(temp,"test"));
    })()
}