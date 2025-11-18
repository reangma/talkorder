const express = require('express');
const router = express.Router();
const {Database} = require('../../src/db');
const config = require('../../src/config');


router.get('/', async (req, res) => {
    res.render('signup');
});   
router.post('/', async (req, res) => {
    const db = new Database();
    const id = req.body.id;

    await db.insertData('service', {
        id: id,
        name: req.body.store_name,
        bot_id: req.body.bot_id
    });
    const { store_name, bot_id } = req.body;
});

module.exports = router;