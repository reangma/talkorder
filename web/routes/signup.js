const express = require('express');
const router = express.Router();
const {Database} = require('../../src/db');
const config = require('../../src/config');


router.get('/', async (req, res) => {
    res.render('signup');
});   
router.post('/', async (req, res) => {
    const db = new Database();
    const { id, store_name, bot_id, password } = req.body;

    await db.insertData('service', {
        id: id,
        name: req.body.store_name,
        bot_id: req.body.bot_id
    });
    
});

module.exports = router;