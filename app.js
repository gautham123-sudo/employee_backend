// Task1: initiate app and run server at 3000
// Professional & Secure Employee App Backend
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// --- Logger ---
function logger(message, ...args) {
    console.log(`[${new Date().toISOString()}] ${message}`, ...args);
}

// --- Security Middleware ---
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'dist/Frontend')));

// --- MongoDB Connection ---
const MONGO_URI = process.env.MONGODB_URI;
if (!MONGO_URI) {
    logger('ERROR: MONGODB_URI not set in environment variables.');
    process.exit(1);
}
mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
});
mongoose.connection.on('connected', () => logger('MongoDB connected'));
mongoose.connection.on('error', err => logger('MongoDB connection error:', err));

// --- Employee Schema ---
const employeeSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    position: { type: String, required: true, trim: true },
    salary: { type: Number, required: true, min: 0 }
});
const Employee = mongoose.model('Employee', employeeSchema);

// --- Health Check ---
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

// --- Get All Employees ---
app.get('/api/employeelist', async (req, res) => {
    try {
        const employees = await Employee.find();
        res.json(employees);
    } catch (error) {
        logger('Error fetching employees:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Get Single Employee ---
app.get('/api/employeelist/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) return res.status(404).json({ message: 'Employee not found' });
        res.json(employee);
    } catch (error) {
        logger('Error fetching employee:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Create Employee ---
app.post('/api/employeelist', async (req, res) => {
    try {
        let { name, location, position, salary } = req.body;
        // Basic input sanitization
        name = typeof name === 'string' ? name.trim() : '';
        location = typeof location === 'string' ? location.trim() : '';
        position = typeof position === 'string' ? position.trim() : '';
        salary = Number(salary);
        if (!name || !location || !position || isNaN(salary)) {
            return res.status(400).json({ message: 'All fields are required and salary must be a number.' });
        }
        const employee = new Employee({ name, location, position, salary });
        const savedEmployee = await employee.save();
        res.status(201).json(savedEmployee);
    } catch (error) {
        logger('Error creating employee:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Update Employee (by body) ---
app.put('/api/employeelist', async (req, res) => {
    try {
        let { _id, id, name, location, position, salary } = req.body;
        const employeeId = _id || id;
        name = typeof name === 'string' ? name.trim() : '';
        location = typeof location === 'string' ? location.trim() : '';
        position = typeof position === 'string' ? position.trim() : '';
        salary = Number(salary);
        if (!employeeId) return res.status(400).json({ message: 'Employee ID is required' });
        if (!name || !location || !position || isNaN(salary)) return res.status(400).json({ message: 'All fields are required and salary must be a number.' });
        const updatedEmployee = await Employee.findByIdAndUpdate(
            employeeId,
            { name, location, position, salary },
            { new: true, runValidators: true }
        );
        if (!updatedEmployee) return res.status(404).json({ message: 'Employee not found' });
        res.json(updatedEmployee);
    } catch (error) {
        logger('Error updating employee:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Delete Employee (by param) ---
app.delete('/api/employeelist/:id', async (req, res) => {
    try {
        const deletedEmployee = await Employee.findByIdAndDelete(req.params.id);
        if (!deletedEmployee) return res.status(404).json({ message: 'Employee not found' });
        res.json({ message: 'Employee deleted successfully' });
    } catch (error) {
        logger('Error deleting employee:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Delete Employee (by body) ---
app.delete('/api/employeelist', async (req, res) => {
    try {
        const { _id } = req.body;
        if (!_id) return res.status(400).json({ message: 'Employee ID is required' });
        const deletedEmployee = await Employee.findByIdAndDelete(_id);
        if (!deletedEmployee) return res.status(404).json({ message: 'Employee not found' });
        res.json({ message: 'Employee deleted successfully' });
    } catch (error) {
        logger('Error deleting employee:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Update Employee (by param) ---
app.put('/api/employeelist/:id', async (req, res) => {
    try {
        let { name, location, position, salary } = req.body;
        name = typeof name === 'string' ? name.trim() : '';
        location = typeof location === 'string' ? location.trim() : '';
        position = typeof position === 'string' ? position.trim() : '';
        salary = Number(salary);
        if (!name || !location || !position || isNaN(salary)) return res.status(400).json({ message: 'All fields are required and salary must be a number.' });
        const updatedEmployee = await Employee.findByIdAndUpdate(
            req.params.id,
            { name, location, position, salary },
            { new: true, runValidators: true }
        );
        if (!updatedEmployee) return res.status(404).json({ message: 'Employee not found' });
        res.json(updatedEmployee);
    } catch (error) {
        logger('Error updating employee:', error);
        res.status(500).json({ message: error.message });
    }
});

// --- Frontend Catch-All ---
app.get('/*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist/Frontend/index.html'));
});

app.listen(PORT, () => {
    logger(`Server started on port ${PORT}`);
    logger(`Frontend: http://localhost:${PORT}/`);
    logger(`API Health: http://localhost:${PORT}/api/health`);
});