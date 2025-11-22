const express = require('express');
const router = express.Router();
const {Database} = require('../../src/db');
const config = require('../../src/config');


router.get('/', async (req, res) => {
    console.log("store route");
    res.render('store');
});   

module.exports = router;