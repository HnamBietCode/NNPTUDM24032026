const mongoose = require('mongoose');
const path = require('path');
const userController = require('./controllers/users');

async function runImport() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect('mongodb://localhost:27017/NNPTUD-C3');
        console.log('Connected.');

        const filePath = path.join(__dirname, 'user.xlsx');
        console.log(`Starting import from ${filePath}...`);
        
        const result = await userController.ImportUsersFromExcel(filePath);
        
        console.log('Import Result:', JSON.stringify(result, null, 2));
    } catch (error) {
        console.error('Import failed:', error);
    } finally {
        await mongoose.connection.close();
        console.log('Disconnected.');
    }
}

runImport();
